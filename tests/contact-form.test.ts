import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contactFormErrors, isReachableContact, FEEDBACK_LIMITS } from "../app/utils/contactForm.ts";
import { isValidFeedbackBody } from "../server/lib/feedback.ts";

const valid = { name: "Aziz", contact: "+998 90 123 45 67", email: "", subject: "", message: "", consent: true };

test("phones and Telegram handles are reachable contacts", () => {
  for (const value of ["+998 90 123 45 67", "901234567", "@aziz_uz", "aziz_uz", "t.me/aziz_uz", "Telegram: @aziz"]) {
    assert.ok(isReachableContact(value), value);
  }
  for (const value of ["", "   ", "123", "@", "+998"]) {
    assert.ok(!isReachableContact(value), value);
  }
});

test("either a contact or an email is enough to send the form", () => {
  const none = { name: false, contact: false, email: false, consent: false };
  assert.deepEqual(contactFormErrors(valid), none);
  assert.deepEqual(contactFormErrors({ ...valid, contact: "", email: "a@example.com" }), none);
  assert.deepEqual(contactFormErrors({ ...valid, contact: "" }), { ...none, contact: true });
});

test("a filled but malformed field is an error even when the other one is fine", () => {
  assert.ok(contactFormErrors({ ...valid, email: "nope" }).email);
  assert.ok(contactFormErrors({ ...valid, contact: "12", email: "a@example.com" }).contact);
});

test("the proxy accepts exactly what the form can send", () => {
  const { consent, ...body } = valid;
  assert.ok(isValidFeedbackBody(body));
  assert.ok(isValidFeedbackBody({ name: "Aziz", email: "a@example.com" }), "older cached form without contact");
  assert.ok(!isValidFeedbackBody({ ...body, contact: "" }));
  assert.ok(!isValidFeedbackBody({ ...body, contact: 998901234567 }));
  assert.ok(!isValidFeedbackBody({ ...body, email: "nope" }));
  assert.ok(!isValidFeedbackBody({ ...body, name: " " }));
  assert.ok(!isValidFeedbackBody(null));
  for (const [key, max] of Object.entries(FEEDBACK_LIMITS)) {
    if (key === "email") continue;
    assert.ok(!isValidFeedbackBody({ ...body, [key]: "1".repeat(max + 1) }), key);
  }
});

test("contact form copy exists in every locale", () => {
  for (const locale of ["ru", "en", "uz"]) {
    const { contact } = JSON.parse(readFileSync(new URL(`../i18n/locales/${locale}.json`, import.meta.url), "utf8"));
    for (const key of ["contact", "contactPlaceholder", "contactRequired"]) assert.ok(contact[key], `${locale}.${key}`);
  }
});
