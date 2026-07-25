import type { Pool } from "mysql2/promise";
import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import type { AppConfig } from "../src/config.js";

const config: AppConfig = {
  NODE_ENV: "test",
  PORT: 3000,
  TRUST_PROXY: 0,
  DB_HOST: "127.0.0.1",
  DB_PORT: 3306,
  DB_NAME: "dcaa_pos_test",
  DB_USER: "test",
  DB_PASSWORD: "test",
  DB_CONNECTION_LIMIT: 1,
  BUSINESS_TIMEZONE: "+08:00",
  SESSION_HOURS: 12,
  LOG_LEVEL: "silent",
};

const unusedPool = {} as Pool;
const app = createApp(unusedPool, config);

describe("HTTP contract", () => {
  it("rejects protected endpoints before touching the database", async () => {
    const response = await request(app).get("/api/v1/items?query=rice");

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      code: "AUTH_REQUIRED",
      message: "A cashier session is required.",
      retryable: false,
    });
  });

  it("returns field-aware validation errors", async () => {
    const response = await request(app).post("/api/v1/auth/login").send({
      username: "",
      password: "",
    });

    expect(response.status).toBe(400);
    expect(response.body.code).toBe("VALIDATION_ERROR");
    expect(response.body.fieldErrors).toMatchObject({
      username: expect.any(Array),
      password: expect.any(Array),
    });
  });

  it("uses the shared error envelope for unknown routes", async () => {
    const response = await request(app).get("/api/v1/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body.code).toBe("NOT_FOUND");
    expect(response.body.retryable).toBe(false);
  });
});
