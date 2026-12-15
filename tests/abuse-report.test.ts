import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ABUSE_CATEGORIES,
  validateReport,
  prefillReportUrl,
  reportErrorKind,
} from "../app/utils/abuseReport.js";

const ADMIN_ENUM = [
  "violent_overthrow", "extremism", "hatred", "false_info", "secrets",
  "defamation_privacy", "porn_drugs_suicide", "disrespect_state", "ip_infringement",
  "illegal_personal_data", "phishing_malware", "unlicensed_goods", "spam",
  "other_illegal", "other",
];
const valid = { url: "https://shop.example.com/a", category: "spam", description: "Sends spam to customers", email: "" };

test("categories equal the admin AbuseCategory enum, in order", () => {
  assert.equal(ADMIN_ENUM.length, 15);
  assert.deepEqual([...ABUSE_CATEGORIES], ADMIN_ENUM);
});

test("every category has a label in ru, en and uz", () => {
  for (const loc of ["ru", "en", "uz"]) {
    const json = JSON.parse(readFileSync(new URL(`../i18n/locales/${loc}.json`, import.meta.url), "utf8"));
    for (const key of ADMIN_ENUM) {
      assert.ok(json.report?.categories?.[key], `${loc}: report.categories.${key}`);
    }
    for (const k of ["title", "intro", "success", "rateLimited", "error"]) {
      assert.ok(json.report?.[k], `${loc}: report.${k}`);
    }
  }
});

test("validateReport accepts a complete report", () => {
  assert.deepEqual(validateReport(valid), {});
});

test("validateReport requires url, category and description", () => {
  const e = validateReport({ url: "", category: "", description: "", email: "" });
  assert.deepEqual(Object.keys(e).sort(), ["category", "description", "url"]);
});

test("validateReport rejects non-http urls and unknown categories", () => {
  assert.ok(validateReport({ ...valid, url: "javascript:alert(1)" }).url);
  assert.ok(validateReport({ ...valid, url: "ftp://x.com/a" }).url);
  assert.ok(validateReport({ ...valid, url: "not a url" }).url);
  assert.ok(validateReport({ ...valid, url: `https://a.com/${"x".repeat(500)}` }).url);
  assert.ok(validateReport({ ...valid, category: "nope" }).category);
});

test("description needs 10..5000 trimmed characters", () => {
  assert.ok(validateReport({ ...valid, description: "  short   " }).description);
  assert.equal(validateReport({ ...valid, description: "x".repeat(10) }).description, undefined);
  assert.ok(validateReport({ ...valid, description: "x".repeat(5001) }).description);
});

test("email is optional but must be valid when present", () => {
  assert.equal(validateReport({ ...valid, email: "" }).email, undefined);
  assert.equal(validateReport({ ...valid, email: undefined }).email, undefined);
  assert.equal(validateReport({ ...valid, email: "a@b.co" }).email, undefined);
  assert.ok(validateReport({ ...valid, email: "bad" }).email);
  assert.ok(validateReport({ ...valid, email: `${"a".repeat(251)}@b.co` }).email);
});

test("prefillReportUrl only accepts http(s) urls", () => {
  assert.equal(prefillReportUrl("https://a.com/x?y=1"), "https://a.com/x?y=1");
  assert.equal(prefillReportUrl("http://a.com"), "http://a.com");
  assert.equal(prefillReportUrl("javascript:alert(1)"), "");
  assert.equal(prefillReportUrl("data:text/html,x"), "");
  assert.equal(prefillReportUrl("//evil.com"), "");
  assert.equal(prefillReportUrl(["https://a.com", "https://b.com"]), "https://a.com");
  assert.equal(prefillReportUrl(undefined), "");
  assert.equal(prefillReportUrl(`https://a.com/${"x".repeat(600)}`), "");
});

test("reportErrorKind maps http statuses", () => {
  assert.equal(reportErrorKind({ statusCode: 429 }), "rateLimited");
  assert.equal(reportErrorKind({ status: 429 }), "rateLimited");
  assert.equal(reportErrorKind({ statusCode: 422 }), "invalid");
  assert.equal(reportErrorKind({ statusCode: 500 }), "error");
  assert.equal(reportErrorKind(null), "error");
});

test("proxy allows POST sites/reports with the lead rate limit", () => {
  const src = readFileSync(new URL("../server/api/backend/[...path].ts", import.meta.url), "utf8");
  assert.match(src, /ALLOWED_POST_PATHS = new Set\(\[[^\]]*"sites\/reports"/s);
  assert.match(src, /LEAD_POST_PATHS = new Set\(\[[^\]]*"sites\/reports"/s);
});

test("report route has no swr and is excluded from the sitemap", () => {
  const config = readFileSync(new URL("../nuxt.config.ts", import.meta.url), "utf8");
  for (const p of ["/site-builder/report", "/en/site-builder/report", "/uz/site-builder/report"]) {
    assert.match(config, new RegExp(`"${p}":\\s*\\{\\s*swr:\\s*false`), p);
    assert.ok(config.includes(`"${p}"`), p);
  }
  const sm = config.slice(config.indexOf("sitemap: {"), config.indexOf("i18n: {"));
  for (const p of ["/site-builder/report", "/en/site-builder/report", "/uz/site-builder/report"]) {
    assert.ok(sm.includes(`"${p}"`), `sitemap exclude ${p}`);
  }
});
