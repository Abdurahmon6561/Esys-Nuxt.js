import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { PRODUCTS, productUrl } from "../app/utils/products.ts";
import {
  SCREEN,
  SITE_BUILDER_EXAMPLES,
  defaultExample,
  exampleImage,
  formatPrice,
  sectionView,
} from "../app/utils/siteBuilderExamples.js";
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

test("titles keep the brand suffix and descriptions fit a search snippet", () => {
  for (const locale of ["ru", "uz", "en"]) {
    const { title, description } = copy(locale).seo;
    assert.ok([...title].length <= 55, `${locale} title is ${[...title].length} characters`);
    assert.ok([...description].length >= 140 && [...description].length <= 160, `${locale} description is ${[...description].length} characters`);
  }
});

test("every example has its images and its texts in every locale", () => {
  for (const { id, rows } of SITE_BUILDER_EXAMPLES) {
    for (const part of ["page", "top", "bar", "desktop"]) {
      assert.ok(existsSync(new URL(`../public${exampleImage(id, part)}`, import.meta.url)), `${id}-${part}`);
    }
    for (const locale of ["ru", "uz", "en"]) {
      const { demo } = copy(locale);
      assert.ok(demo.types[id] && demo.alt[id], `${locale}.${id}`);
      assert.ok(demo.language[SITE_BUILDER_EXAMPLES.find((example) => example.id === id)!.lang], `${locale}.language`);
      for (const { key } of rows) assert.ok(demo.questions[key], `${locale}.questions.${key}`);
    }
  }
});

test("each answer points at a section inside its page image", () => {
  for (const example of SITE_BUILDER_EXAMPLES) {
    const lastPan = (example.height - SCREEN.height) / (example.height - SCREEN.header);
    for (const { key, target } of example.rows) {
      const { pan, top, size } = sectionView(example, target);
      assert.ok(pan >= 0 && pan <= lastPan, `${example.id}.${key} pan ${pan}`);
      assert.ok(top >= 0 && size > 0 && top + size <= 1, `${example.id}.${key} outline`);
    }
    assert.equal(sectionView(example, example.rows[0].target).pan, 0, `${example.id} opens at the top`);
  }
});

test("a visitor starts with an example in their own language when there is one", () => {
  assert.equal(SITE_BUILDER_EXAMPLES[defaultExample("uz")].lang, "uz");
  assert.equal(SITE_BUILDER_EXAMPLES[defaultExample("ru")].lang, "ru");
  assert.equal(defaultExample("en"), 0);
});

test("the page image keeps the proportions of the page it shows", () => {
  for (const { id, height, image } of SITE_BUILDER_EXAMPLES) {
    const expected = ((height - SCREEN.header) * image.width) / SCREEN.width;
    assert.ok(Math.abs(image.height - expected) <= 1, `${id}: ${image.height} against ${expected}`);
  }
});

test("prices are grouped by thousands with non-breaking spaces", () => {
  assert.equal(formatPrice(5000), "5\u00a0000");
  assert.equal(formatPrice(250000), "250\u00a0000");
  assert.equal(formatPrice(900), "900");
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
