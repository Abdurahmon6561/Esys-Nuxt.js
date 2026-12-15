// Public complaint form (/site-builder/report): category keys mirror the
// admin AbuseCategory enum (same order), validation mirrors AbuseReportController.
export const ABUSE_CATEGORIES = Object.freeze([
  "violent_overthrow",
  "extremism",
  "hatred",
  "false_info",
  "secrets",
  "defamation_privacy",
  "porn_drugs_suicide",
  "disrespect_state",
  "ip_infringement",
  "illegal_personal_data",
  "phishing_malware",
  "unlicensed_goods",
  "spam",
  "other_illegal",
  "other",
]);

const URL_MAX = 500;
const EMAIL_MAX = 255;
const DESC_MIN = 10;
const DESC_MAX = 5000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isHttpUrl = (value) => {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

// Returns { field: "required" | "invalid" | "tooShort" | "tooLong" }; {} when valid.
export function validateReport(input) {
  const errors = {};
  const url = String(input?.url ?? "").trim();
  const category = String(input?.category ?? "");
  const description = String(input?.description ?? "").trim();
  const email = String(input?.email ?? "").trim();

  if (!url) errors.url = "required";
  else if (url.length > URL_MAX || !isHttpUrl(url)) errors.url = "invalid";

  if (!category) errors.category = "required";
  else if (!ABUSE_CATEGORIES.includes(category)) errors.category = "invalid";

  if (!description) errors.description = "required";
  else if (description.length < DESC_MIN) errors.description = "tooShort";
  else if (description.length > DESC_MAX) errors.description = "tooLong";

  if (email && (email.length > EMAIL_MAX || !EMAIL_RE.test(email))) {
    errors.email = "invalid";
  }
  return errors;
}

// ?url= prefill: http(s) only and within the backend limit, otherwise empty.
export function prefillReportUrl(raw) {
  const value = String(Array.isArray(raw) ? raw[0] ?? "" : raw ?? "").trim();
  return value && value.length <= URL_MAX && isHttpUrl(value) ? value : "";
}

export function reportErrorKind(error) {
  const status = error?.statusCode ?? error?.status;
  if (status === 429) return "rateLimited";
  if (status === 422) return "invalid";
  return "error";
}
