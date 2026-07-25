import { Router } from "express";
import type { Pool, RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { formatCents, parseMoneyToCents } from "../money.js";

interface ShortcutRow extends RowDataPacket {
  slot_number: string;
  item_id: string | null;
  item_name: string | null;
  description: string | null;
  price: string | null;
  barcode: string | null;
  category_id: string | null;
}

interface ItemRow extends RowDataPacket {
  item_id: string;
  item_name: string;
  description: string | null;
  price: string;
  barcode: string | null;
  category_id: string | null;
}

const itemQuerySchema = z.object({
  query: z.string().trim().max(100).optional(),
  barcode: z.string().trim().max(155).optional(),
});

const categoryNames = ["Viands", "Drinks", "Snacks", "Others"] as const;

function categoryForSlot(slotNumber: number): { id: string; name: string } {
  const index = Math.min(Math.floor((Math.max(slotNumber, 1) - 1) / 15), 3);
  return {
    id: String(index + 1),
    name: categoryNames[index] ?? "Others",
  };
}

export function createCatalogRouter(pool: Pool): Router {
  const router = Router();

  router.get("/shortcuts", async (_request, response) => {
    const [rows] = await pool.query<ShortcutRow[]>(
      `SELECT ss.Button_name AS slot_number,
              CAST(ss.ID AS CHAR) AS item_id,
              COALESCE(i.Item_name, ss.Product_Name) AS item_name,
              COALESCE(i.Description, ss.Product_Description) AS description,
              CAST(COALESCE(i.Price, ss.Price) AS CHAR) AS price,
              i.Barcode AS barcode,
              CAST(COALESCE(i.Item_type_idItem_type, ss.item_type_id) AS CHAR) AS category_id
         FROM shortcut_settings ss
         LEFT JOIN items i ON i.idItems = ss.ID
        ORDER BY CAST(ss.Button_name AS UNSIGNED)`,
    );

    const categories = categoryNames.map((name, index) => ({
      id: String(index + 1),
      name,
      shortcuts: rows
        .filter((row) => {
          const slot = Number(row.slot_number);
          return Math.floor((Math.max(slot, 1) - 1) / 15) === index;
        })
        .filter((row) => row.item_id && row.item_name && row.price !== null)
        .map((row) => ({
          slot: Number(row.slot_number),
          item: {
            id: row.item_id!,
            name: row.item_name!,
            description: row.description ?? "",
            price: formatCents(parseMoneyToCents(row.price!)),
            barcode: row.barcode,
            categoryId: row.category_id ?? categoryForSlot(Number(row.slot_number)).id,
          },
        })),
    }));

    response.json({ categories });
  });

  router.get("/", async (request, response) => {
    const input = itemQuerySchema.parse(request.query);
    const values: string[] = [];
    let whereClause = "";
    if (input.barcode) {
      whereClause = "WHERE Barcode = ?";
      values.push(input.barcode);
    } else if (input.query) {
      whereClause = "WHERE Item_name LIKE ?";
      values.push(`%${input.query}%`);
    }

    const [rows] = await pool.query<ItemRow[]>(
      `SELECT CAST(idItems AS CHAR) AS item_id,
              Item_name AS item_name,
              Description AS description,
              CAST(Price AS CHAR) AS price,
              Barcode AS barcode,
              CAST(Item_type_idItem_type AS CHAR) AS category_id
         FROM items
         ${whereClause}
        ORDER BY Item_name
        LIMIT 50`,
      values,
    );

    response.json({
      items: rows.map((row) => ({
        id: row.item_id,
        name: row.item_name,
        description: row.description ?? "",
        price: formatCents(parseMoneyToCents(row.price)),
        barcode: row.barcode,
        categoryId: row.category_id,
      })),
    });
  });

  return router;
}
