import { test } from "node:test";
import assert from "node:assert/strict";
import { cmsHtmlDirective } from "../app/utils/cmsHtml.js";

// Fake element: counts innerHTML writes, like a browser re-parse would.
const element = (ssrHtml = "") => {
  let html = ssrHtml;
  const el = {
    writes: 0,
    get innerHTML() { return html; },
    set innerHTML(value: string) { html = value; el.writes++; },
    hasChildNodes: () => html !== "",
  };
  return el;
};

test("SSR renders the HTML through getSSRProps", () => {
  assert.deepEqual(cmsHtmlDirective.getSSRProps({ value: "<p>A</p>" }), { innerHTML: "<p>A</p>" });
  assert.deepEqual(cmsHtmlDirective.getSSRProps({ value: null }), { innerHTML: "" });
});

test("hydration keeps the server HTML instead of re-parsing it", () => {
  const el = element("<p>A</p>");
  cmsHtmlDirective.beforeMount(el, { value: "<p>A</p>" });
  assert.equal(el.writes, 0);
  assert.equal(el.innerHTML, "<p>A</p>");
});

test("client-side render and later changes write the HTML", () => {
  const el = element();
  cmsHtmlDirective.beforeMount(el, { value: "<p>A</p>" });
  assert.equal(el.innerHTML, "<p>A</p>");
  cmsHtmlDirective.updated(el, { value: "<p>A</p>", oldValue: "<p>A</p>" });
  assert.equal(el.writes, 1, "an unchanged value must not re-parse");
  cmsHtmlDirective.updated(el, { value: "<p>B</p>", oldValue: "<p>A</p>" });
  assert.equal(el.innerHTML, "<p>B</p>");
  cmsHtmlDirective.updated(el, { value: undefined, oldValue: "<p>B</p>" });
  assert.equal(el.innerHTML, "");
});

test("pages render CMS HTML with v-cms-html, not v-html", async () => {
  const { readdirSync, readFileSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");
  const walk = (dir: string): string[] => readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : path.endsWith(".vue") ? [path] : [];
  });
  const offenders = walk("app").filter((file) => /\sv-html=/.test(readFileSync(file, "utf8")));
  assert.deepEqual(offenders, []);
});
