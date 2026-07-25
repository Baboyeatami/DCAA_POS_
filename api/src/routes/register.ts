import { Router } from "express";
import type { Pool, RowDataPacket } from "mysql2/promise";
import { formatCents, parseMoneyToCents } from "../money.js";

interface RegisterRow extends RowDataPacket {
  next_value: number;
  today_total: string | null;
}

export function createRegisterRouter(pool: Pool): Router {
  const router = Router();

  router.get("/status", async (request, response) => {
    const [rows] = await pool.query<RegisterRow[]>(
      `SELECT seq.next_value,
              (SELECT CAST(COALESCE(SUM(total), 0) AS CHAR)
                 FROM pos_sales
                WHERE cashier_user_id = ?
                  AND DATE(created_at) = CURDATE()) AS today_total
         FROM pos_receipt_sequence seq
        WHERE seq.id = 1`,
      [request.auth!.userId],
    );
    const status = rows[0];
    response.json({
      nextReceiptNumber: String(status?.next_value ?? 1).padStart(10, "0"),
      todaySales: formatCents(parseMoneyToCents(status?.today_total ?? "0")),
      businessDate: new Date().toISOString().slice(0, 10),
    });
  });

  return router;
}
