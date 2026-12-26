import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { PRODUCTS, productUrl } from "../app/utils/products.ts";
import { STATIC_PAGE_LASTMOD } from "../server/utils/static-page-lastmod.ts";
import { isValidFeedbackBody } from "../server/lib/feedback.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const copy = (locale: string) => JSON.parse(read(`i18n/locales/${locale}.json`)).siteBuilder;
const shape = (value: unknown): unknown =>
  value && typeof value === "object"
    ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)]))
    : typeof value;

test("the landing has the same complete copy in every locale", () => {
  for (const locale of ["uz", "en"]) assert.deepEqual(shape(copy(locale)), shape(copy("ru")), locale);
});

test("no locale text uses characters vue-i18n treats as syntax", () => {
  for (const locale of ["ru", "uz", "en"]) assert.doesNotMatch(JSON.stringify(Object.values(copy(locale))), /[@|]/, locale);
});

test("every example has its screenshot", () => {
  for (const id of Object.keys(copy("ru").examples.items)) {
    assert.ok(existsSync(new URL(`../public/images/site-builder/${id}.webp`, import.meta.url)), id);
  }
});

test("the home card leads to the landing while the product is not live", () => {
  const sites = PRODUCTS.find((product) => product.id === "sites");
  assert.equal(sites?.page, "/site-builder");
  assert.equal(productUrl("sites", "ru"), null);
});

test("the landing is in the sitemap in every locale", () => {
  for (const loc of ["/site-builder", "/en/site-builder", "/uz/site-builder"]) assert.ok(STATIC_PAGE_LASTMOD[loc], loc);
});

test("an early-access request passes the proxy without email", () => {
  assert.ok(isValidFeedbackBody({ name: "Test", contact: "+998 90 000 00 00", email: "", subject: "ESYS Sites", message: "" }));
});
