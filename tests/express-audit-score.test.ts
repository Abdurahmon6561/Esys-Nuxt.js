import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checksScore,
  totalScore,
  scoreBand,
  priorityFixes,
  speedChecks,
  looksLikeSite,
  type AuditCheck,
} from "../app/utils/audit/score.ts";

const check = (id: string, status: AuditCheck["status"], critical = false, unscored = false): AuditCheck => ({
  id,
  group: "content",
  status,
  critical,
  value: {},
  unscored,
});

test("checks score weights critical x3 and ignores info, skipped and speed rows", () => {
  const checks = [
    check("title", "fail", true),
    check("lang", "good"),
    check("og", "warn"),
    check("twitter_card", "info"),
    check("canonical", "skipped"),
    check("lcp", "fail", false, true),
  ];
  // earned 0*3 + 1 + 0.5 = 1.5 of 5
  assert.equal(checksScore(checks), 30);
  assert.equal(checksScore([check("a", "info")]), null);
});

test("total score is 35/25/40 and re-weights missing PageSpeed parts", () => {
  assert.equal(totalScore({ performance: 40, seo: 90, checks: 80 }), 69);
  assert.equal(totalScore({ performance: null, seo: null, checks: 72 }), 72);
  assert.equal(totalScore({ performance: 50, seo: null, checks: 100 }), 77);
  assert.equal(totalScore({ checks: null }), null);
});

test("score bands", () => {
  assert.equal(scoreBand(85), "good");
  assert.equal(scoreBand(84), "average");
  assert.equal(scoreBand(50), "average");
  assert.equal(scoreBand(49), "poor");
});

test("priority fixes: critical failures first, then failures, then warnings", () => {
  const fixes = priorityFixes([
    check("og", "warn"),
    check("lcp", "fail", false, true),
    check("sitemap", "fail"),
    check("noindex", "fail", true),
    check("lang", "good"),
    check("viewport", "warn", true),
  ]);
  assert.deepEqual(fixes.map((c) => c.id), ["noindex", "sitemap", "lcp", "viewport", "og"]);
});

test("priority fixes keep only one speed metric", () => {
  const fixes = priorityFixes([
    check("lcp", "fail", false, true),
    check("tbt", "warn", false, true),
    check("fcp", "warn", false, true),
    check("hsts", "warn"),
    check("img_alt", "warn"),
  ]);
  assert.deepEqual(fixes.map((c) => c.id), ["lcp", "hsts", "img_alt"]);
});

test("speed checks use Core Web Vitals thresholds and stay unscored", () => {
  const rows = speedChecks(
    {
      performance_score: 64,
      seo_score: 92,
      lcp: { value: 2400 },
      cls: { value: 0.3 },
      tbt: { value: 450 },
      fcp: null,
    },
    { overall_category: "SLOW" },
  );
  const byId = Object.fromEntries(rows.map((r) => [r.id, r.status]));
  assert.deepEqual(byId, {
    mobile_speed: "warn",
    lcp: "good",
    cls: "fail",
    tbt: "warn",
    fcp: "skipped",
    field_data: "fail",
  });
  assert.ok(rows.every((r) => r.unscored));
  assert.ok(speedChecks(null, null).every((r) => r.status === "skipped"));
});

test("looksLikeSite accepts domains and rejects junk", () => {
  for (const ok of ["example.uz", "https://www.example.uz/page?x=1", "домен.рф"]) assert.ok(looksLikeSite(ok), ok);
  for (const bad of ["", "localhost", "hello world.uz", "127.0.0.1", "example"]) assert.ok(!looksLikeSite(bad), bad);
});

test("check map counts cover every group and add up to the number in the heading", async () => {
  const { GROUP_CHECK_COUNTS, GROUP_ORDER } = await import("../app/utils/audit/score.ts");
  const { readFileSync } = await import("node:fs");
  assert.deepEqual(Object.keys(GROUP_CHECK_COUNTS).sort(), [...GROUP_ORDER].sort());
  const total = Object.values(GROUP_CHECK_COUNTS).reduce((sum, n) => sum + n, 0);
  for (const locale of ["ru", "en", "uz"]) {
    const messages = JSON.parse(readFileSync(new URL(`../i18n/locales/${locale}.json`, import.meta.url), "utf8"));
    assert.match(messages.tools.audit.groupsInfo.title, new RegExp(`\\b${total}\\b`), locale);
  }
});
