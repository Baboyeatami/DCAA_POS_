import "dotenv/config";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import mysql from "mysql2/promise";
import { loadConfig } from "./config.js";

const config = loadConfig();
const migrationPath = resolve(process.cwd(), "migrations/001_android_pos.sql");
const sql = await readFile(migrationPath, "utf8");
const connection = await mysql.createConnection({
  host: config.DB_HOST,
  port: config.DB_PORT,
  database: config.DB_NAME,
  user: config.DB_USER,
  password: config.DB_PASSWORD,
  timezone: config.BUSINESS_TIMEZONE,
  multipleStatements: true,
});

try {
  await connection.query(
    `CREATE TABLE IF NOT EXISTS pos_schema_migrations (
       name VARCHAR(190) NOT NULL,
       applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
       PRIMARY KEY (name)
     ) ENGINE = InnoDB`,
  );
  const migrationName = "001_android_pos.sql";
  const [rows] = await connection.query<mysql.RowDataPacket[]>(
    "SELECT name FROM pos_schema_migrations WHERE name = ?",
    [migrationName],
  );
  if (rows.length > 0) {
    console.log(`${migrationName} is already applied.`);
  } else {
    await connection.query(sql);
    await connection.execute(
      "INSERT INTO pos_schema_migrations (name) VALUES (?)",
      [migrationName],
    );
    console.log(`Applied migrations/${migrationName}`);
  }
} finally {
  await connection.end();
}
