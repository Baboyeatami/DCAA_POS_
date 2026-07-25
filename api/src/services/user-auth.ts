import type { Pool, RowDataPacket } from "mysql2/promise";
import { AppError } from "../errors.js";
import {
  hashPassword,
  safeLegacyPasswordEquals,
  verifyPassword,
} from "../security.js";
import { normalizeRole } from "../middleware/auth.js";

export interface AuthenticatedUser {
  id: number;
  username: string;
  displayName: string;
  role: string;
}

interface UserRow extends RowDataPacket {
  idusers: number;
  UserName: string;
  Name: string | null;
  Password: string;
  password_hash: string | null;
  usertype: string;
}

export async function verifyUserCredentials(
  pool: Pool,
  username: string,
  password: string,
): Promise<AuthenticatedUser> {
  const [rows] = await pool.query<UserRow[]>(
    `SELECT idusers, UserName, Name, Password, password_hash, usertype
       FROM users
      WHERE UserName = ?
      LIMIT 1`,
    [username],
  );
  const user = rows[0];
  if (!user) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Username or password is invalid.");
  }

  const passwordIsValid = user.password_hash
    ? await verifyPassword(password, user.password_hash)
    : safeLegacyPasswordEquals(password, user.Password ?? "");
  if (!passwordIsValid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Username or password is invalid.");
  }

  if (!user.password_hash) {
    const encodedHash = await hashPassword(password);
    await pool.execute(
      `UPDATE users
          SET password_hash = ?
        WHERE idusers = ?
          AND password_hash IS NULL`,
      [encodedHash, user.idusers],
    );
  }

  return {
    id: user.idusers,
    username: user.UserName,
    displayName: user.Name ?? user.UserName,
    role: normalizeRole(user.usertype),
  };
}
