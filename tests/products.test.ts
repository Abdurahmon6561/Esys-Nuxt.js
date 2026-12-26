import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FOOTER_PRODUCTS, LIVE_PRODUCTS, PRODUCTS, productUrl } from "../app/utils/products.ts";

const LOCALES = ["ru", "uz", "en"];
const messages = (locale: string) =>
  JSON.parse(readFileSync(new URL(`../i18n/locales/${locale}.json`, import.meta.url), "utf8"));

test("productUrl links each locale to the matching product landing", () => {
  assert.equal(productUrl("mail", "ru"), "https://esys.email");
  assert.equal(productUrl("mail", "uz"), "https://esys.email/uz");
  assert.equal(productUrl("mail", "en"), "https://esys.email/en");
});

test("productUrl falls back to the default landing for an unknown locale", () => {
  assert.equal(productUrl("mail", "de"), "https://esys.email");
});

test("a product in development has no outside link and is not listed as live", () => {
  assert.equal(productUrl("sites", "ru"), null);
  assert.deepEqual(LIVE_PRODUCTS.map((product) => product.id), ["mail"]);
});

test("the footer links live products and those with a page on this site", () => {
  assert.deepEqual(FOOTER_PRODUCTS.map((product) => product.id), ["mail", "sites"]);
  for (const product of FOOTER_PRODUCTS) assert.ok(productUrl(product.id, "ru") || product.page, product.id);
});

test("every product has complete copy in every locale", () => {
  for (const locale of LOCALES) {
    const { homeProducts, footer } = messages(locale);
    assert.ok(homeProducts.title && homeProducts.subtitle, locale);
    assert.ok(footer.links.products, locale);
    for (const { id, status } of PRODUCTS) {
      const copy = homeProducts.items[id];
      for (const key of ["name", "text", "note", "cta"]) assert.ok(copy?.[key], `${locale}.${id}.${key}`);
      assert.ok(homeProducts.status[status], `${locale}.status.${status}`);
    }
  }
});

// The prompt bar of the sites illustration is 190 units wide. The current
// lines measure 126-142 units in the browser; 20 characters is the budget
// that keeps a new line inside it.
test("the sites illustration prompt is at most 20 characters in every locale", () => {
  for (const locale of LOCALES) {
    const prompt = messages(locale).homeProducts.art?.prompt;
    assert.ok(prompt, `${locale}.homeProducts.art.prompt`);
    assert.ok(prompt.length <= 20, `${locale}: "${prompt}" is ${prompt.length} characters`);
  }
});
