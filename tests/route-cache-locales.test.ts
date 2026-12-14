import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Cached SSR must cover every locale prefix: "/services/**" alone left the
// en/uz service pages and the home pages uncached (TTFB 1.2-1.8s).
const config = readFileSync(new URL("../nuxt.config.ts", import.meta.url), "utf8");
const routeRules = config.slice(config.indexOf("routeRules: {"), config.indexOf("runtimeConfig:"));
const hasSwr = (path: string) =>
  new RegExp(`"${path.replace(/[*/]/g, "\\$&")}":\\s*\\{[^}]*swr:\\s*\\d+`, "s").test(routeRules)
  || new RegExp(`"${path.replace(/[*/]/g, "\\$&")}":\\s*\\{(?:[^{}]|\\{[^{}]*\\})*swr:\\s*\\d+`, "s").test(routeRules);

test("cached SSR covers the public legal pages in ru, en and uz", () => {
  const missing = ["/site-builder/**", "/en/site-builder/**", "/uz/site-builder/**"].filter((p) => !hasSwr(p));
  assert.deepEqual(missing, []);
});

test("cached SSR covers home, listings and record pages in ru, en and uz", () => {
  const missing: string[] = [];
  for (const prefix of ["", "/en", "/uz"]) {
    const home = prefix || "/";
    for (const path of [home, `${prefix}/services`, `${prefix}/services/**`, `${prefix}/blog`, `${prefix}/blog/**`,
      `${prefix}/portfolio`, `${prefix}/portfolio/**`, `${prefix}/pricing`, `${prefix}/about`]) {
      if (!hasSwr(path)) missing.push(path);
    }
  }
  assert.deepEqual(missing, []);
});
