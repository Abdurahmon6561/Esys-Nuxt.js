import { test } from "node:test";
import assert from "node:assert/strict";
import { publicMediaUrl } from "../app/utils/schemaOrg.js";

const opts = { apiOrigin: "https://panel.esys.pro", siteUrl: "https://esys.pro" };

test("CMS storage URLs move to the public site host", () => {
  assert.equal(
    publicMediaUrl("https://panel.esys.pro/storage/blogs/main-images/6.webp", opts),
    "https://esys.pro/storage/blogs/main-images/6.webp",
  );
  assert.equal(
    publicMediaUrl("/storage/portfolios/11/a.jpg", opts),
    "https://esys.pro/storage/portfolios/11/a.jpg",
  );
});

test("other URLs stay absolute and untouched", () => {
  assert.equal(publicMediaUrl("https://cdn.example.com/x.png", opts), "https://cdn.example.com/x.png");
  assert.equal(publicMediaUrl("https://panel.esys.pro/other/x.png", opts), "https://panel.esys.pro/other/x.png");
  assert.equal(publicMediaUrl("/images/x.png", opts), "https://panel.esys.pro/images/x.png");
});

test("empty input and a missing API origin are safe", () => {
  assert.equal(publicMediaUrl("", opts), undefined);
  assert.equal(publicMediaUrl(undefined, opts), undefined);
  assert.equal(
    publicMediaUrl("https://panel.esys.pro/storage/a.webp", { apiOrigin: "", siteUrl: "https://esys.pro" }),
    "https://panel.esys.pro/storage/a.webp",
  );
});
