import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";
import { AppError } from "../errors.js";

interface LastInsertIdRow extends RowDataPacket {
  incremented_value: number | string;
}

export async function allocateReceiptNumber(
  connection: PoolConnection,
): Promise<string> {
  const [result] = await connection.execute<ResultSetHeader>(
    `UPDATE pos_receipt_sequence
        SET next_value = LAST_INSERT_ID(next_value + 1)
      WHERE id = 1`,
  );
  if (result.affectedRows !== 1) {
    throw registerNotInitialized();
  }

  const [rows] = await connection.query<LastInsertIdRow[]>(
    "SELECT LAST_INSERT_ID() AS incremented_value",
  );
  const incrementedValue = Number(rows[0]?.incremented_value);
  const allocatedValue = incrementedValue - 1;
  if (!Number.isSafeInteger(allocatedValue) || allocatedValue < 1) {
    throw registerNotInitialized();
  }

  return String(allocatedValue).padStart(10, "0");
}

function registerNotInitialized(): AppError {
  return new AppError(
    503,
    "REGISTER_NOT_INITIALIZED",
    "The receipt sequence has not been initialized.",
    true,
  );
}
