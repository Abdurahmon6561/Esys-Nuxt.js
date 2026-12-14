import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LEGAL_DOC_SLUGS,
  isLegalDoc,
  legalDocPath,
  formatLegalDate,
  isFutureDate,
  resolveLegalError,
} from "../app/utils/legalDocs.js";

test("isLegalDoc accepts only the five public slugs", () => {
  assert.deepEqual(LEGAL_DOC_SLUGS, ["terms", "privacy", "cookies", "subprocessors", "ai-terms"]);
  assert.equal(isLegalDoc("ai-terms"), true);
  assert.equal(isLegalDoc("ai_terms"), false);
  assert.equal(isLegalDoc("terms"), true);
  assert.equal(isLegalDoc("ai_terms"), false);
  assert.equal(isLegalDoc(undefined), false);
  assert.equal(isLegalDoc("constructor"), false);
});

test("legalDocPath builds locale-prefixed paths", () => {
  assert.equal(legalDocPath("ru", "terms"), "/site-builder/terms");
  assert.equal(legalDocPath("en", "privacy"), "/en/site-builder/privacy");
  assert.equal(legalDocPath("uz", "terms", 2), "/uz/site-builder/terms/v/2");
  assert.equal(legalDocPath("ru", "cookies", 1), "/site-builder/cookies/v/1");
});

test("formatLegalDate renders dd.mm.yyyy in Asia/Tashkent", () => {
  assert.equal(formatLegalDate("2026-12-13T10:00:00+05:00"), "13.12.2026");
  // 20:00 UTC is already the next day in Tashkent (UTC+5)
  assert.equal(formatLegalDate("2026-12-13T20:00:00Z"), "14.12.2026");
  assert.equal(formatLegalDate(null), "");
  assert.equal(formatLegalDate("garbage"), "");
});

test("isFutureDate compares against a given now", () => {
  const now = new Date("2026-12-14T00:00:00Z");
  assert.equal(isFutureDate("2026-12-20T00:00:00Z", now), true);
  assert.equal(isFutureDate("2026-12-01T00:00:00Z", now), false);
  assert.equal(isFutureDate(null, now), false);
});

test("resolveLegalError keeps 404 and maps other failures to 503", () => {
  assert.equal(resolveLegalError(404), 404);
  assert.equal(resolveLegalError(500), 503);
  assert.equal(resolveLegalError(undefined), 503);
});
