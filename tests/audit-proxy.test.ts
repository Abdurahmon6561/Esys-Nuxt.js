import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidAuditBody, createRateLimiter } from "../server/utils/audit-proxy.ts";

test("audit run bodies need a url and a known locale", () => {
  assert.ok(isValidAuditBody("audit/page", { url: "example.uz" }));
  assert.ok(isValidAuditBody("audit/speed", { url: "example.uz", locale: "uz" }));
  assert.ok(!isValidAuditBody("audit/speed", { url: "example.uz", locale: "de" }));
  assert.ok(!isValidAuditBody("audit/page", { url: "" }));
  assert.ok(!isValidAuditBody("audit/page", { url: "x".repeat(2049) }));
  assert.ok(!isValidAuditBody("audit/other", { url: "example.uz" }));
  assert.ok(!isValidAuditBody("audit/page", null));
});

test("audit lead bodies are validated", () => {
  const lead = { url: "example.uz", name: "Aziz", contact: "@aziz_uz", locale: "ru", score: 61, problems: ["noindex", "og_image"] };
  assert.ok(isValidAuditBody("audit/lead", lead));
  assert.ok(!isValidAuditBody("audit/lead", { ...lead, contact: "1" }));
  assert.ok(!isValidAuditBody("audit/lead", { ...lead, score: 101 }));
  assert.ok(!isValidAuditBody("audit/lead", { ...lead, problems: ["<b>"] }));
  assert.ok(!isValidAuditBody("audit/lead", { ...lead, locale: undefined }));
});

test("rate limiter blocks past the max within the window", () => {
  const limited = createRateLimiter(1000, 2);
  assert.equal(limited("ip", 0), false);
  assert.equal(limited("ip", 10), false);
  assert.equal(limited("ip", 20), true);
  assert.equal(limited("ip", 1500), false);
});

test("client ip ignores the spoofable first X-Forwarded-For entry", async () => {
  const { resolveClientIp: clientIp } = await import("../server/utils/audit-proxy.ts");
  assert.equal(clientIp({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "1.1.1.1, 203.0.113.7" }), "203.0.113.7");
  assert.equal(clientIp({ "x-real-ip": "198.51.100.2", "x-forwarded-for": "6.6.6.6" }), "198.51.100.2");
  assert.equal(clientIp({ "x-forwarded-for": "6.6.6.6, 198.51.100.9" }), "198.51.100.9");
  assert.equal(clientIp({ "cf-connecting-ip": "<script>" }, "127.0.0.1"), "127.0.0.1");
  assert.equal(clientIp({}), "unknown");
});

test("desktop shot is an allowed audit run path", () => {
  assert.ok(isValidAuditBody("audit/shot", { url: "example.uz" }));
  assert.ok(!isValidAuditBody("audit/shot", { url: "" }));
});
