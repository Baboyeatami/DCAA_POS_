import { describe, expect, it } from "vitest";
import {
  createOpaqueToken,
  hashPassword,
  hashToken,
  safeLegacyPasswordEquals,
  verifyPassword,
} from "../src/security.js";

describe("security helpers", () => {
  it("hashes opaque tokens without retaining the raw token", () => {
    const token = createOpaqueToken();
    expect(token.length).toBeGreaterThan(20);
    expect(hashToken(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashToken(token)).not.toContain(token);
  });

  it("verifies scrypt passwords", async () => {
    const encoded = await hashPassword("correct horse battery staple");
    await expect(
      verifyPassword("correct horse battery staple", encoded),
    ).resolves.toBe(true);
    await expect(verifyPassword("wrong", encoded)).resolves.toBe(false);
  });

  it("compares legacy plaintext values through fixed-size digests", () => {
    expect(safeLegacyPasswordEquals("secret", "secret")).toBe(true);
    expect(safeLegacyPasswordEquals("secret", "different")).toBe(false);
  });
});
