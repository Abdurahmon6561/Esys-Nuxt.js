import { test } from "node:test";
import assert from "node:assert/strict";
import { shouldShowConsultantInvite } from "../app/utils/consultantInvite.ts";

const base = { path: "/", focusedTag: "BODY", focusedEditable: false };

test("invites on ordinary pages", () => {
  assert.equal(shouldShowConsultantInvite(base), true);
  assert.equal(shouldShowConsultantInvite({ ...base, path: "/en/services/websites" }), true);
});

test("never on the SEO checker: the tool has its own call to action", () => {
  for (const path of ["/tools/website-seo-checker", "/uz/tools/website-seo-checker/", "/en/tools/website-seo-checker"]) {
    assert.equal(shouldShowConsultantInvite({ ...base, path }), false, path);
  }
});

test("not while the visitor is typing", () => {
  for (const focusedTag of ["INPUT", "TEXTAREA", "SELECT"]) {
    assert.equal(shouldShowConsultantInvite({ ...base, focusedTag }), false, focusedTag);
  }
  assert.equal(shouldShowConsultantInvite({ ...base, focusedTag: "DIV", focusedEditable: true }), false);
  assert.equal(shouldShowConsultantInvite({ ...base, focusedTag: "BUTTON" }), true);
});
