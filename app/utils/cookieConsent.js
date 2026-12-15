// Cookie consent contract (shared with admin.esys cabinet and client sites;
// the storage format must stay identical).
//   key   cookie_consent_v2
//   value {"v":2,"analytics":bool,"marketing":bool,"ts":"<ISO string>"}
//   legacy key cookie_consent === "accepted" migrates to both true.
//   anything else (or invalid JSON) means "no consent decision".
export const KEY = "cookie_consent_v2";
export const LEGACY_KEY = "cookie_consent";
export const CONSENT_EVENT = "cookie-consent-changed";

/** Stores a decision and returns it. */
export function writeConsent(storage, { analytics, marketing }, now = new Date()) {
  const value = {
    v: 2,
    analytics: analytics === true,
    marketing: marketing === true,
    ts: now.toISOString(),
  };
  storage.setItem(KEY, JSON.stringify(value));
  return value;
}

function parseStored(storage) {
  try {
    const raw = storage.getItem(KEY);
    if (raw === null || raw === undefined) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || data.v !== 2) return null;
    return {
      v: 2,
      analytics: data.analytics === true,
      marketing: data.marketing === true,
      ts: typeof data.ts === "string" ? data.ts : "",
    };
  } catch {
    return null;
  }
}

/** Current consent, migrating the legacy flag once; null when undecided. */
export function readConsent(storage, now = new Date()) {
  if (!storage) return null;
  const current = parseStored(storage);
  if (current) return current;
  try {
    if (storage.getItem(LEGACY_KEY) === "accepted") {
      return writeConsent(storage, { analytics: true, marketing: true }, now);
    }
  } catch {
    /* storage unavailable */
  }
  return null;
}

/** "necessary" is always allowed; other categories need an explicit opt-in. */
export function allows(consent, category) {
  if (category === "necessary") return true;
  if (category !== "analytics" && category !== "marketing") return false;
  return consent ? consent[category] === true : false;
}

/** Google Consent Mode v2 state: analytics_storage from analytics, ad_* from marketing. */
export function gtagConsentState(consent) {
  const analytics = allows(consent, "analytics") ? "granted" : "denied";
  const marketing = allows(consent, "marketing") ? "granted" : "denied";
  return {
    analytics_storage: analytics,
    ad_storage: marketing,
    ad_user_data: marketing,
    ad_personalization: marketing,
  };
}

/** Consent from localStorage, or null (also when storage is blocked). */
export function readStoredConsent() {
  try {
    return readConsent(localStorage);
  } catch {
    return null;
  }
}
