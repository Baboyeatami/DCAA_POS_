import { describe, expect, it } from "vitest";

import { normalizeApiBaseUrl } from "./api";

describe("API server address normalization", () => {
  it("accepts LAN addresses with or without a protocol", () => {
    expect(normalizeApiBaseUrl("192.168.1.180:3000")).toBe(
      "http://192.168.1.180:3000",
    );
    expect(normalizeApiBaseUrl("https://pos-api.dcaa.local/")).toBe(
      "https://pos-api.dcaa.local",
    );
  });

  it("rejects unsupported protocols and URL paths", () => {
    expect(() => normalizeApiBaseUrl("ftp://192.168.1.180")).toThrow();
    expect(() =>
      normalizeApiBaseUrl("http://192.168.1.180:3000/api/v1"),
    ).toThrow();
  });
});
