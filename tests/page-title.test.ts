import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  formatPageTitle,
  BRAND_SUFFIX,
  BRAND_NAME,
  TITLE_SUFFIX_MAX,
} from "../app/utils/pageTitle.js";

test("short title gets the ' | ESYS' suffix", () => {
  assert.equal(BRAND_SUFFIX, " | ESYS");
  assert.equal(formatPageTitle("Услуги"), "Услуги | ESYS");
});

test("title of exactly 55 characters still gets the suffix", () => {
  const title = "a".repeat(55);
  assert.equal(TITLE_SUFFIX_MAX, 55);
  assert.equal(formatPageTitle(title), `${title} | ESYS`);
});

test("title of 56 characters is rendered as is", () => {
  const title = "a".repeat(56);
  assert.equal(formatPageTitle(title), title);
});

test("Cyrillic is counted by characters, not UTF-8 bytes", () => {
  const ru55 = "ж".repeat(55); // 110 bytes in UTF-8
  assert.equal(formatPageTitle(ru55), `${ru55} | ESYS`);
  assert.equal(formatPageTitle("ж".repeat(56)), "ж".repeat(56));
});

test("uz ʻ and astral symbols count as one code point each", () => {
  const uz = "oʻ".repeat(27) + "x"; // 55 code points
  assert.equal(formatPageTitle(uz), `${uz} | ESYS`);
  const emoji = "😀".repeat(55); // 110 UTF-16 units, 55 code points
  assert.equal(formatPageTitle(emoji), `${emoji} | ESYS`);
});

test("empty or missing title renders just the brand name", () => {
  assert.equal(formatPageTitle(""), BRAND_NAME);
  assert.equal(formatPageTitle("   "), BRAND_NAME);
  assert.equal(formatPageTitle(undefined), BRAND_NAME);
  assert.equal(formatPageTitle(null), BRAND_NAME);
});

test("surrounding whitespace is trimmed before counting", () => {
  assert.equal(formatPageTitle("  Блог  "), "Блог | ESYS");
});

test("app.vue titleTemplate uses formatPageTitle, no old suffix left", () => {
  const app = readFileSync(new URL("../app/app.vue", import.meta.url), "utf8");
  assert.match(app, /titleTemplate:\s*\(chunk\)\s*=>\s*formatPageTitle\(chunk\)/);
  assert.doesNotMatch(app, /- Evolution Systems/);
});
