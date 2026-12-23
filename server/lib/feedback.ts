import { contactFormErrors, FEEDBACK_LIMITS } from "../../app/utils/contactForm.ts";

/** Validates a contact form body before it is proxied to the backend. */
export function isValidFeedbackBody(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const input = body as Record<string, unknown>;
  const fields: Record<string, string> = {};

  for (const [key, max] of Object.entries(FEEDBACK_LIMITS)) {
    const value = input[key] ?? "";
    if (typeof value !== "string" || value.length > max) return false;
    fields[key] = value;
  }

  const errors = contactFormErrors({
    name: fields.name ?? "",
    contact: fields.contact ?? "",
    email: fields.email ?? "",
    consent: true, // checked in the form, not part of the request
  });
  return !Object.values(errors).some(Boolean);
}
