import { Router } from "express";
import type { Pool } from "mysql2/promise";
import { z } from "zod";
import { createCashSale } from "../services/sale-service.js";

const saleSchema = z.object({
  clientTransactionId: z.uuid(),
  lines: z
    .array(
      z.object({
        itemId: z.string().trim().min(1).max(64),
        quantity: z.string().regex(/^\d{1,7}(?:\.\d{1,3})?$/),
      }),
    )
    .min(1)
    .max(100),
  cashTendered: z.string().regex(/^\d{1,10}(?:\.\d{1,2})?$/),
  managerOverrideToken: z.string().min(20).max(200).optional(),
});

export function createSalesRouter(pool: Pool): Router {
  const router = Router();

  router.post("/", async (request, response) => {
    const input = saleSchema.parse(request.body);
    const receipt = await createCashSale(pool, request.auth!.userId, input);
    request.log.info(
      {
        saleId: receipt.saleId,
        receiptNumber: receipt.receiptNumber,
        cashierUserId: request.auth!.userId,
      },
      "Cash sale completed",
    );
    response.status(201).json(receipt);
  });

  return router;
}
