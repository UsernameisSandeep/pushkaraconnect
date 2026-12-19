import test from "node:test";
import assert from "node:assert/strict";
import { issueAdminToken, verifyAdminToken, TOKEN_TTL_SECONDS } from "../src/auth.js";

const secret = "test-only-secret-that-is-at-least-32-characters-long";

test("signed admin token contains the admin identity", () => {
  const token = issueAdminToken("admin@example.test", secret, 1_700_000_000_000);
  assert.deepEqual(
    verifyAdminToken(token, secret, 1_700_000_001_000),
    { email: "admin@example.test", role: "admin" }
  );
});

test("expired admin tokens are rejected", () => {
  const now = 1_700_000_000_000;
  const token = issueAdminToken("admin@example.test", secret, now);
  assert.equal(verifyAdminToken(token, secret, now + (TOKEN_TTL_SECONDS + 1) * 1000), null);
});

test("tampered tokens and wrong secrets are rejected", () => {
  const token = issueAdminToken("admin@example.test", secret);
  assert.equal(verifyAdminToken(`${token.slice(0, -1)}x`, secret), null);
  assert.equal(verifyAdminToken(token, "wrong-secret-that-is-also-long-enough-123"), null);
});

test("short signing secrets cannot issue tokens", () => {
  assert.throws(() => issueAdminToken("admin@example.test", "short"));
});
