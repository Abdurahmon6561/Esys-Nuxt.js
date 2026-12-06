import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { auditOgSummary, buildAuditOgSvg, loadOgFonts } from "../server/lib/audit-og.ts";

const fonts = loadOgFonts(
  readFileSync(new URL("../server/assets/fonts/Montserrat-Bold.ttf", import.meta.url)),
  readFileSync(new URL("../server/assets/fonts/Montserrat-SemiBold.ttf", import.meta.url)),
);
const LABELS = {
  tool: "Проверка сайта",
  bands: { good: "Хорошо", average: "Есть что улучшить", poor: "Много ошибок" },
  status: { fail: "Ошибка", warn: "Внимание", good: "Хорошо" },
  cta: "Проверьте свой сайт бесплатно",
  path: "esys.pro/tools/website-seo-checker",
};
const page = {
  final_url: "https://client.uz/",
  checks: [
    { id: "a", group: "access", status: "good", critical: true },
    { id: "b", group: "content", status: "warn", critical: false },
    { id: "c", group: "content", status: "fail", critical: false },
  ],
};

test("summary without PageSpeed has counts but no score", () => {
  const summary = auditOgSummary(page as never, null);
  assert.equal(summary.host, "client.uz");
  assert.equal(summary.score, null);
  assert.deepEqual(summary.counts, { good: 1, warn: 1, fail: 1 });
});

test("summary with PageSpeed has the same total score as the report", () => {
  const lab = { performance_score: 90, seo_score: 100, lcp: { value: 1200, display: "1.2 s" }, cls: null, tbt: null, fcp: null, speed_index: null };
  const summary = auditOgSummary(page as never, { lab, field: null } as never);
  assert.equal(typeof summary.score, "number");
  assert.ok(summary.score! > 0 && summary.score! <= 100);
});

test("svg draws text as paths, never as raw text or markup from the host", () => {
  const svg = buildAuditOgSvg({ host: "<script>x</script>.uz", score: 72, counts: { good: 30, warn: 5, fail: 2 } }, LABELS, fonts);
  assert.match(svg, /^<svg[^>]+width="1200" height="630"/);
  assert.ok(!svg.includes("<text"));
  assert.ok(!svg.includes("<script"));
  assert.ok(svg.includes("<path"));
});

test("svg without score omits the ring", () => {
  const svg = buildAuditOgSvg({ host: "client.uz", score: null, counts: { good: 1, warn: 0, fail: 0 } }, LABELS, fonts);
  assert.ok(!svg.includes('class="ring"'));
});
