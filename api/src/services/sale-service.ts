import type {
  Pool,
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";
import { AppError } from "../errors.js";
import {
  calculateLineTotalCents,
  formatCents,
  parseMoneyToCents,
  parseQuantityToThousandths,
} from "../money.js";
import { hashToken } from "../security.js";
import { allocateReceiptNumber } from "./receipt-sequence.js";

export interface SaleLineInput {
  itemId: string;
  quantity: string;
}

export interface CreateSaleInput {
  clientTransactionId: string;
  lines: SaleLineInput[];
  cashTendered: string;
  managerOverrideToken?: string | undefined;
}

export interface SaleReceipt {
  saleId: number;
  receiptNumber: string;
  total: string;
  cashTendered: string;
  change: string;
  createdAt: string;
}

interface ExistingSaleRow extends RowDataPacket {
  id: number;
  receipt_number: string;
  total: string;
  cash_tendered: string;
  change_amount: string;
  created_at: Date | string;
}

interface ItemRow extends RowDataPacket {
  item_id: string;
  item_name: string;
  price: string;
}

interface OverrideRow extends RowDataPacket {
  id: number;
  manager_user_id: number;
}

interface InsertResult extends ResultSetHeader {
  insertId: number;
}

interface ResolvedLine {
  itemId: string;
  itemName: string;
  quantity: string;
  unitPriceCents: number;
  subtotalCents: number;
}

export async function createCashSale(
  pool: Pool,
  cashierUserId: number,
  input: CreateSaleInput,
): Promise<SaleReceipt> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const existing = await findExistingSale(connection, input.clientTransactionId);
    if (existing) {
      await connection.commit();
      return mapExistingSale(existing);
    }

    const resolvedLines = await resolveLines(connection, input.lines);
    const needsOverride = input.lines.some(
      (line) => parseQuantityToThousandths(line.quantity) % 1_000 !== 0,
    );
    const override = needsOverride
      ? await consumeManagerOverride(
          connection,
          cashierUserId,
          input.managerOverrideToken,
        )
      : null;

    const totalCents = resolvedLines.reduce(
      (sum, line) => sum + line.subtotalCents,
      0,
    );
    const cashTenderedCents = parseMoneyToCents(input.cashTendered);
    if (cashTenderedCents < totalCents) {
      throw new AppError(
        422,
        "INSUFFICIENT_CASH",
        "Cash tendered is less than the sale total.",
      );
    }
    const changeCents = cashTenderedCents - totalCents;

    const receiptNumber = await allocateReceiptNumber(connection);

    const [saleResult] = await connection.execute<InsertResult>(
      `INSERT INTO pos_sales
         (receipt_number, client_transaction_id, cashier_user_id,
          total, cash_tendered, change_amount, payment_method,
          manager_override_user_id)
       VALUES (?, ?, ?, ?, ?, ?, 'CASH', ?)`,
      [
        receiptNumber,
        input.clientTransactionId,
        cashierUserId,
        formatCents(totalCents),
        formatCents(cashTenderedCents),
        formatCents(changeCents),
        override?.manager_user_id ?? null,
      ],
    );

    for (const line of resolvedLines) {
      await connection.execute(
        `INSERT INTO invoice
           (Item_name, quantity, price, subTotal, OR_, user_id, date,
            StudentID, Items_idItems, sale_id)
        VALUES (?, ?, ?, ?, ?, ?, NOW(), '', ?, ?)`,
        [
          // Legacy Java reports treat invoice.Item_name as the numeric item ID.
          line.itemId,
          line.quantity,
          formatCents(line.unitPriceCents),
          formatCents(line.subtotalCents),
          receiptNumber,
          cashierUserId,
          line.itemId,
          saleResult.insertId,
        ],
      );
    }

    if (override) {
      await connection.execute(
        `UPDATE pos_manager_overrides
            SET used_at = NOW(), sale_id = ?
          WHERE id = ?`,
        [saleResult.insertId, override.id],
      );
      await connection.execute(
        `INSERT INTO pos_audit_events
           (event_type, actor_user_id, cashier_user_id, sale_id, details)
         VALUES ('MANAGER_OVERRIDE_USED', ?, ?, ?, JSON_OBJECT('purpose', 'DECIMAL_QUANTITY'))`,
        [
          override.manager_user_id,
          cashierUserId,
          saleResult.insertId,
        ],
      );
    }

    await connection.commit();
    return {
      saleId: saleResult.insertId,
      receiptNumber,
      total: formatCents(totalCents),
      cashTendered: formatCents(cashTenderedCents),
      change: formatCents(changeCents),
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    await connection.rollback();
    if (isDuplicateEntry(error)) {
      const existing = await findExistingSale(connection, input.clientTransactionId);
      if (existing) {
        return mapExistingSale(existing);
      }
    }
    throw error;
  } finally {
    connection.release();
  }
}

async function resolveLines(
  connection: PoolConnection,
  inputLines: SaleLineInput[],
): Promise<ResolvedLine[]> {
  const uniqueItemIds = [...new Set(inputLines.map((line) => line.itemId))];
  const placeholders = uniqueItemIds.map(() => "?").join(", ");
  const [itemRows] = await connection.query<ItemRow[]>(
    `SELECT CAST(idItems AS CHAR) AS item_id,
            Item_name AS item_name,
            CAST(Price AS CHAR) AS price
       FROM items
      WHERE idItems IN (${placeholders})`,
    uniqueItemIds,
  );
  const itemsById = new Map(itemRows.map((item) => [item.item_id, item]));
  const missing = uniqueItemIds.filter((itemId) => !itemsById.has(itemId));
  if (missing.length > 0) {
    throw new AppError(
      422,
      "ITEM_NOT_FOUND",
      `The following items no longer exist: ${missing.join(", ")}.`,
    );
  }

  return inputLines.map((line) => {
    const item = itemsById.get(line.itemId)!;
    const quantityThousandths = parseQuantityToThousandths(line.quantity);
    const unitPriceCents = parseMoneyToCents(item.price);
    return {
      itemId: item.item_id,
      itemName: item.item_name,
      quantity: line.quantity,
      unitPriceCents,
      subtotalCents: calculateLineTotalCents(unitPriceCents, quantityThousandths),
    };
  });
}

async function consumeManagerOverride(
  connection: PoolConnection,
  cashierUserId: number,
  token: string | undefined,
): Promise<OverrideRow> {
  if (!token) {
    throw new AppError(
      403,
      "MANAGER_OVERRIDE_REQUIRED",
      "Decimal quantity requires a manager override.",
    );
  }

  const [rows] = await connection.query<OverrideRow[]>(
    `SELECT id, manager_user_id
       FROM pos_manager_overrides
      WHERE token_hash = ?
        AND cashier_user_id = ?
        AND used_at IS NULL
        AND expires_at > NOW()
      FOR UPDATE`,
    [hashToken(token), cashierUserId],
  );
  const override = rows[0];
  if (!override) {
    throw new AppError(
      403,
      "MANAGER_OVERRIDE_INVALID",
      "The manager override is invalid or expired.",
    );
  }
  return override;
}

async function findExistingSale(
  connection: Pool | PoolConnection,
  clientTransactionId: string,
): Promise<ExistingSaleRow | null> {
  const [rows] = await connection.query<ExistingSaleRow[]>(
    `SELECT id, receipt_number, CAST(total AS CHAR) AS total,
            CAST(cash_tendered AS CHAR) AS cash_tendered,
            CAST(change_amount AS CHAR) AS change_amount, created_at
       FROM pos_sales
      WHERE client_transaction_id = ?
      LIMIT 1`,
    [clientTransactionId],
  );
  return rows[0] ?? null;
}

function mapExistingSale(row: ExistingSaleRow): SaleReceipt {
  return {
    saleId: row.id,
    receiptNumber: row.receipt_number,
    total: row.total,
    cashTendered: row.cash_tendered,
    change: row.change_amount,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : new Date(row.created_at).toISOString(),
  };
}

function isDuplicateEntry(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ER_DUP_ENTRY"
  );
}
