import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EMAIL_OFF,
  EMAIL_ON,
  optOutOfEmailObfuscation,
} from "../server/utils/email-obfuscation.ts";

const page = () => ({
  bodyPrepend: ["<noscript>gtm</noscript>"],
  body: ['<div id="__nuxt"><a href="mailto:hi@esys.pro">hi@esys.pro</a></div>'],
  bodyAppend: ['<script type="application/json" id="__NUXT_DATA__">[]</script>'],
});

test("whole body is wrapped in Cloudflare's email_off/email_on markers", () => {
  const html = optOutOfEmailObfuscation(page());
  const rendered = [...html.bodyPrepend, ...html.body, ...html.bodyAppend].join("");

  assert.ok(rendered.startsWith(EMAIL_OFF), rendered);
  assert.ok(rendered.endsWith(EMAIL_ON), rendered);
  assert.ok(rendered.includes('href="mailto:hi@esys.pro"'));
  assert.equal(EMAIL_OFF, "<!--email_off-->");
  assert.equal(EMAIL_ON, "<!--email_on-->");
});

test("markers stay outside the Vue app root so hydration is unaffected", () => {
  const html = optOutOfEmailObfuscation(page());

  assert.deepEqual(html.body, page().body);
  assert.equal(html.bodyPrepend[0], EMAIL_OFF);
  assert.equal(html.bodyAppend.at(-1), EMAIL_ON);
});

test("input is not mutated and repeat calls do not double-wrap", () => {
  const original = page();
  const once = optOutOfEmailObfuscation(original);
  const twice = optOutOfEmailObfuscation(once);

  assert.deepEqual(original, page());
  assert.deepEqual(twice, once);
});
