import mysql, { type Pool } from "mysql2/promise";
import type { AppConfig } from "./config.js";

export function createDatabasePool(config: AppConfig): Pool {
  return mysql.createPool({
    host: config.DB_HOST,
    port: config.DB_PORT,
    database: config.DB_NAME,
    user: config.DB_USER,
    password: config.DB_PASSWORD,
    connectionLimit: config.DB_CONNECTION_LIMIT,
    waitForConnections: true,
    queueLimit: 0,
    timezone: config.BUSINESS_TIMEZONE,
    decimalNumbers: false,
    namedPlaceholders: false,
  });
}
