import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createDatabasePool } from "./db.js";

const config = loadConfig();
const pool = createDatabasePool(config);
const app = createApp(pool, config);
const server = app.listen(config.PORT, "0.0.0.0", () => {
  console.log(`DCAA POS API listening on port ${config.PORT}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}; closing API.`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
