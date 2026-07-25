import type {
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from "mysql2/promise";
import { describe, expect, it, vi } from "vitest";
import { AppError } from "../src/errors.js";
import { allocateReceiptNumber } from "../src/services/receipt-sequence.js";

function connectionWith(
  affectedRows: number,
  incrementedValue: number | string | undefined,
): PoolConnection {
  const result = { affectedRows } as ResultSetHeader;
  const rows =
    incrementedValue === undefined
      ? []
      : [{ incremented_value: incrementedValue } as RowDataPacket];

  return {
    execute: vi.fn().mockResolvedValue([result, []]),
    query: vi.fn().mockResolvedValue([rows, []]),
  } as unknown as PoolConnection;
}

describe("receipt sequence", () => {
  it("allocates the prior next value as a ten-digit receipt", async () => {
    const connection = connectionWith(1, 2241);

    await expect(allocateReceiptNumber(connection)).resolves.toBe("0000002240");
    expect(connection.execute).toHaveBeenCalledWith(
      expect.stringContaining("LAST_INSERT_ID(next_value + 1)"),
    );
    expect(connection.query).toHaveBeenCalledWith(
      "SELECT LAST_INSERT_ID() AS incremented_value",
    );
  });

  it("accepts BIGINT values returned as strings", async () => {
    const connection = connectionWith(1, "2241");

    await expect(allocateReceiptNumber(connection)).resolves.toBe("0000002240");
  });

  it("rejects a missing sequence row", async () => {
    const connection = connectionWith(0, undefined);

    await expect(allocateReceiptNumber(connection)).rejects.toMatchObject<
      Partial<AppError>
    >({
      status: 503,
      code: "REGISTER_NOT_INITIALIZED",
      retryable: true,
    });
    expect(connection.query).not.toHaveBeenCalled();
  });

  it("rejects an invalid allocated value", async () => {
    const connection = connectionWith(1, 1);

    await expect(allocateReceiptNumber(connection)).rejects.toMatchObject<
      Partial<AppError>
    >({
      code: "REGISTER_NOT_INITIALIZED",
    });
  });
});
