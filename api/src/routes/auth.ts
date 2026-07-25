import { Router } from "express";
import rateLimit from "express-rate-limit";
import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import type { AppConfig } from "../config.js";
import { AppError } from "../errors.js";
import { requireAuth } from "../middleware/auth.js";
import { createOpaqueToken, hashToken } from "../security.js";
import { verifyUserCredentials } from "../services/user-auth.js";

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
  deviceName: z.string().trim().min(1).max(120).optional(),
});

const managerOverrideSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

interface InsertResult extends ResultSetHeader {
  insertId: number;
}

interface OverrideRow extends RowDataPacket {
  id: number;
}

export function createAuthRouter(pool: Pool, config: AppConfig): Router {
  const router = Router();
  const auth = requireAuth(pool);

  router.post(
    "/login",
    rateLimit({
      windowMs: 15 * 60 * 1_000,
      limit: 20,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: {
        code: "LOGIN_RATE_LIMITED",
        message: "Too many login attempts. Try again later.",
        retryable: true,
      },
    }),
    async (request, response) => {
      const input = loginSchema.parse(request.body);
      const user = await verifyUserCredentials(pool, input.username, input.password);
      if (!["CASHIER", "MANAGER", "ADMIN"].includes(user.role)) {
        throw new AppError(403, "ROLE_NOT_ALLOWED", "This account cannot use the POS.");
      }

      const token = createOpaqueToken();
      const tokenHash = hashToken(token);
      const [result] = await pool.execute<InsertResult>(
        `INSERT INTO pos_auth_sessions
           (token_hash, user_id, role, device_name, expires_at)
         VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? HOUR))`,
        [
          tokenHash,
          user.id,
          user.role,
          input.deviceName ?? "Android POS",
          config.SESSION_HOURS,
        ],
      );

      response.status(201).json({
        token,
        expiresInSeconds: config.SESSION_HOURS * 60 * 60,
        sessionId: result.insertId,
        user,
      });
    },
  );

  router.post("/logout", auth, async (request, response) => {
    await pool.execute(
      `UPDATE pos_auth_sessions
          SET revoked_at = NOW()
        WHERE id = ?`,
      [request.auth!.sessionId],
    );
    response.status(204).send();
  });

  router.post("/manager-override", auth, async (request, response) => {
    const input = managerOverrideSchema.parse(request.body);
    const manager = await verifyUserCredentials(pool, input.username, input.password);
    if (!["MANAGER", "ADMIN"].includes(manager.role)) {
      throw new AppError(403, "MANAGER_REQUIRED", "Manager credentials are required.");
    }

    const token = createOpaqueToken();
    const [result] = await pool.execute<InsertResult>(
      `INSERT INTO pos_manager_overrides
         (token_hash, manager_user_id, cashier_user_id, expires_at)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 2 MINUTE))`,
      [hashToken(token), manager.id, request.auth!.userId],
    );

    await pool.execute(
      `INSERT INTO pos_audit_events
         (event_type, actor_user_id, cashier_user_id, details)
       VALUES ('MANAGER_OVERRIDE_GRANTED', ?, ?, JSON_OBJECT('overrideId', ?))`,
      [manager.id, request.auth!.userId, result.insertId],
    );

    const [rows] = await pool.query<OverrideRow[]>(
      "SELECT id FROM pos_manager_overrides WHERE id = ?",
      [result.insertId],
    );
    response.status(201).json({
      token,
      expiresInSeconds: 120,
      overrideId: rows[0]?.id ?? result.insertId,
      manager: {
        id: manager.id,
        displayName: manager.displayName,
      },
    });
  });

  return router;
}
