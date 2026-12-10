import { test } from "node:test";
import assert from "node:assert/strict";
import { errorPageRobots, serviceRobots } from "../app/utils/robots.js";
import { serviceCanonical, servicePath } from "../app/utils/serviceSeo.js";

const siteUrl = "https://esys.pro";
const locales = ["ru", "uz", "en"];
const aliases = ["mobile-applications", "branding", "websites"];

// Shape of /api/services/view/{alias} for a published service + translation.
const viewSeo = (locale: string, alias: string, robots = "index") => ({
  robots,
  canonical: null,
  resolved: {
    robots: `${robots}, follow`,
    canonical: `${siteUrl}${servicePath(locale, alias)}`,
  },
});

test("service paths: ru unprefixed, uz/en prefixed", () => {
  assert.equal(servicePath("ru", "branding"), "/services/branding");
  assert.equal(servicePath("uz", "branding"), "/uz/services/branding");
  assert.equal(servicePath("en", "branding"), "/en/services/branding");
});

test("every published service renders index, follow and a self-canonical in every locale", () => {
  for (const alias of aliases) {
    for (const locale of locales) {
      const seo = viewSeo(locale, alias);
      const path = servicePath(locale, alias);
      assert.equal(serviceRobots(seo), "index, follow", `${locale} ${alias}`);
      assert.equal(serviceCanonical(seo, siteUrl, path), `${siteUrl}${path}`, `${locale} ${alias}`);
    }
  }
});

test("empty or missing SEO fields never produce noindex", () => {
  for (const seo of [null, undefined, {}, { robots: null }, { robots: "" }, { resolved: null }]) {
    assert.equal(serviceRobots(seo), "index, follow", JSON.stringify(seo));
  }
  assert.equal(serviceCanonical(null, siteUrl, "/uz/services/branding"), `${siteUrl}/uz/services/branding`);
});

test("a resolved noindex not backed by the stored field does not noindex the page", () => {
  const seo = { robots: "index", resolved: { robots: "noindex, follow" } };
  assert.equal(serviceRobots(seo), "index, follow");
});

test("explicit robots=noindex in the page's SEO fields still wins", () => {
  for (const locale of locales) {
    assert.equal(serviceRobots(viewSeo(locale, "support", "noindex")), "noindex, follow");
  }
});

test("error page: noindex only when the server rendered the error", () => {
  assert.equal(errorPageRobots(true), "noindex");
  // Client-only failure (stale _nuxt chunk after a deploy) on a 200 page.
  assert.equal(errorPageRobots(false), undefined);
});
