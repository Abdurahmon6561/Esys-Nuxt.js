import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hasBlockType,
  relatedArticles,
  relatedServiceCards,
} from "../app/utils/relatedContent.js";

test("relatedServiceCards keeps complete links and strips short_text markup", () => {
  const cards = relatedServiceCards([
    { title: " CRM ", alias: "crm-systems", short_text: "<p>CRM &mdash; <b>под ключ</b></p>", image: "/i.svg" },
    { title: "Сайты", alias: "websites", short_text: null },
    { title: "", alias: "empty-title" },
    { title: "No alias", alias: null },
    null,
  ]);

  assert.deepEqual(cards, [
    { title: "CRM", alias: "crm-systems", text: "CRM — под ключ", image: "/i.svg" },
    { title: "Сайты", alias: "websites", text: "", image: null },
  ]);
});

test("relatedServiceCards tolerates a missing field (old cached responses)", () => {
  assert.deepEqual(relatedServiceCards(undefined), []);
  assert.deepEqual(relatedServiceCards({}), []);
});

test("relatedArticles drops incomplete items and caps at three", () => {
  const items = ["a", "b", "c", "d"].map((alias) => ({ alias, title: alias.toUpperCase() }));

  assert.deepEqual(relatedArticles([{ alias: "x" }, ...items]).map((i) => i.alias), ["a", "b", "c"]);
  assert.deepEqual(relatedArticles(items, 2).map((i) => i.alias), ["a", "b"]);
  assert.deepEqual(relatedArticles(null), []);
});

test("hasBlockType finds a CMS block by type", () => {
  assert.equal(hasBlockType([{ type: "faq" }, { type: "articles" }], "articles"), true);
  assert.equal(hasBlockType([{ type: "faq" }, null], "articles"), false);
  assert.equal(hasBlockType(undefined, "articles"), false);
});
