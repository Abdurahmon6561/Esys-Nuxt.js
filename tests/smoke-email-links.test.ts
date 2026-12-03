import { test } from "node:test";
import assert from "node:assert/strict";
import { SMOKE_PATHS, checkPage, smokeUrls } from "../scripts/smoke/email-links.ts";

const good = '<footer><a href="mailto:hi@esys.pro">hi@esys.pro</a></footer>';

test("a 200 page with a real mailto: link passes", () => {
  assert.deepEqual(checkPage(200, good), []);
});

test("Cloudflare-obfuscated email links are reported", () => {
  const html =
    '<a href="/cdn-cgi/l/email-protection#eb8382ab8e98">Написать нам</a>' +
    '<span class="__cf_email__" data-cfemail="f19998b1">[email&#160;protected]</span>';

  const problems = checkPage(200, html);

  assert.ok(problems.some((p) => p.includes("/cdn-cgi/l/email-protection")), problems.join());
  assert.ok(problems.some((p) => p.includes("data-cfemail")), problems.join());
  assert.ok(problems.some((p) => p.includes("mailto:")), problems.join());
});

test("a non-200 response is reported", () => {
  assert.deepEqual(checkPage(503, good), ["HTTP 503"]);
});

test("every locale of the key pages is covered", () => {
  for (const path of ["/", "/en", "/uz", "/contact", "/en/contact", "/uz/contact",
    "/services", "/en/services", "/uz/services", "/blog", "/portfolio"]) {
    assert.ok(SMOKE_PATHS.includes(path), path);
  }
});

test("urls are built against the base without double slashes", () => {
  assert.deepEqual(smokeUrls("https://esys.pro/", ["/", "/en"]), [
    "https://esys.pro/",
    "https://esys.pro/en",
  ]);
});
