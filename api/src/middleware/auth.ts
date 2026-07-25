import type { NextFunction, Request, Response } from "express";
import type { Pool, RowDataPacket } from "mysql2/promise";
import { AppError } from "../errors.js";
import { hashToken } from "../security.js";

interface SessionRow extends RowDataPacket {
  session_id: number;
  user_id: number;
  role: string;
  UserName: string;
  Name: string | null;
}

export function requireAuth(pool: Pool) {
  return async function authenticate(
    request: Request,
    _response: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const authorization = request.header("authorization");
      if (!authorization?.startsWith("Bearer ")) {
        throw new AppError(401, "AUTH_REQUIRED", "A cashier session is required.");
      }

      const rawToken = authorization.slice("Bearer ".length).trim();
      const tokenHash = hashToken(rawToken);
      const [rows] = await pool.query<SessionRow[]>(
        `SELECT s.id AS session_id, s.user_id, s.role, u.UserName, u.Name
           FROM pos_auth_sessions s
           JOIN users u ON u.idusers = s.user_id
          WHERE s.token_hash = ?
            AND s.revoked_at IS NULL
            AND s.expires_at > NOW()
          LIMIT 1`,
        [tokenHash],
      );
      const session = rows[0];
      if (!session) {
        throw new AppError(401, "SESSION_EXPIRED", "The cashier session has expired.");
      }

      request.auth = {
        sessionId: session.session_id,
        userId: session.user_id,
        username: session.UserName,
        displayName: session.Name ?? session.UserName,
        role: normalizeRole(session.role),
        tokenHash,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function normalizeRole(role: string): string {
  const normalized = role.trim().toUpperCase();
  if (normalized === "CASHER") {
    return "CASHIER";
  }
  return normalized;
}
