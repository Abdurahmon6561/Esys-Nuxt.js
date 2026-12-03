import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildRedirectMap,
  isRedirectPath,
  STATIC_REDIRECTS,
} from "../server/utils/redirects.ts";

test("redirect lookup covers every page path", () => {
  for (const path of [
    "/services",
    "/services/websites",
    "/en/services/websites",
    "/uz/services/websites",
    "/portfolio",
    "/portfolio/project",
    "/en/portfolio/project",
    "/uz/portfolio/project",
    "/blog/post",
    "/en/blog/old-slug",
    "/tools/old-tool",
    "/about-us",
  ]) {
    assert.equal(isRedirectPath(path), true, path);
  }

  for (const path of [
    "/",
    "/_nuxt/entry.js",
    "/_ipx/w_640/image.webp",
    "/api/backend/blogs",
    "/__sitemap__/ru.xml",
    "/sitemap_index.xml",
    "/indexnow-key.txt",
  ]) {
    assert.equal(isRedirectPath(path), false, path);
  }
});

test("redirect map keeps the static fallback under CMS rows", () => {
  assert.deepEqual(STATIC_REDIRECTS["/portfolio/v-united"], {
    to: "/portfolio",
    code: 301,
  });
  assert.deepEqual(STATIC_REDIRECTS["/uz/portfolio/v-united"], {
    to: "/uz/portfolio",
    code: 301,
  });
  assert.deepEqual(STATIC_REDIRECTS["/en/portfolio/v-united"], {
    to: "/en/portfolio",
    code: 301,
  });
  assert.equal(isRedirectPath("/uz/portfolio/v-united"), true);
  assert.equal(isRedirectPath("/en/portfolio/v-united"), true);

  const map = buildRedirectMap([
    { from: "/services/old", to: "/services/new" },
    { from: "/portfolio/v-united", to: "/portfolio/archive", code: 302 },
  ]);

  assert.deepEqual(map["/services/old"], {
    to: "/services/new",
    code: 301,
  });
  assert.deepEqual(map["/portfolio/v-united"], {
    to: "/portfolio/archive",
    code: 302,
  });
});

test("the plural /contacts guess redirects to /contact in every locale", () => {
  const map = buildRedirectMap([]);
  assert.deepEqual(map["/contacts"], { to: "/contact", code: 301 });
  assert.deepEqual(map["/uz/contacts"], { to: "/uz/contact", code: 301 });
  assert.deepEqual(map["/en/contacts"], { to: "/en/contact", code: 301 });
});
