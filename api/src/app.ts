import express, { type Express } from "express";
import helmet from "helmet";
import type { Pool } from "mysql2/promise";
import pino from "pino";
import { pinoHttp } from "pino-http";
import type { AppConfig } from "./config.js";
import { errorHandler, notFoundHandler } from "./errors.js";
import { requireAuth } from "./middleware/auth.js";
import { createAuthRouter } from "./routes/auth.js";
import { createCatalogRouter } from "./routes/catalog.js";
import { createRegisterRouter } from "./routes/register.js";
import { createSalesRouter } from "./routes/sales.js";

export function createApp(pool: Pool, config: AppConfig): Express {
  const app = express();
  const logger = pino({
    level: config.LOG_LEVEL,
    redact: {
      paths: [
        "req.headers.authorization",
        "req.body.password",
        "req.body.managerOverrideToken",
        "res.headers['set-cookie']",
      ],
      censor: "[REDACTED]",
    },
  });

  app.set("trust proxy", config.TRUST_PROXY);
  app.disable("x-powered-by");
  app.use(pinoHttp({ logger }));
  app.use(helmet());
  app.use(express.json({ limit: "64kb" }));

  app.get("/health", async (_request, response) => {
    await pool.query("SELECT 1");
    response.json({ status: "ok" });
  });

  app.use("/api/v1/auth", createAuthRouter(pool, config));
  app.use("/api/v1/catalog", requireAuth(pool), createCatalogRouter(pool));
  app.use("/api/v1/items", requireAuth(pool), createCatalogRouter(pool));
  app.use("/api/v1/register", requireAuth(pool), createRegisterRouter(pool));
  app.use("/api/v1/sales", requireAuth(pool), createSalesRouter(pool));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
