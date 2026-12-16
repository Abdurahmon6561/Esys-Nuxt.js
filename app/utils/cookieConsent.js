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

// ---- withdrawal: tracker cookies ----

const TRACKER_COOKIES = {
  analytics: [/^_ga$/, /^_ga_/, /^_gid$/, /^_gat/, /^_ym/, /^yandexuid$/, /^yuidss$/, /^ymex$/, /^yabs-sid$/],
  marketing: [/^_gcl_/],
};

/** True when `name` is a tracker cookie of one of `categories`. */
export function isTrackerCookie(name, categories) {
  return categories.some((c) => (TRACKER_COOKIES[c] || []).some((re) => re.test(name)));
}

/** Categories that were allowed before and are not allowed now. */
export function downgradedCategories(previous, next) {
  return ["analytics", "marketing"].filter((c) => allows(previous, c) && !allows(next, c));
}

/**
 * Cookie Domain attributes to try: "" (host-only), the host, and every parent
 * domain with and without the leading dot, never the bare TLD. IPs and
 * single-label hosts only get host-only.
 */
export function cookieDomains(hostname) {
  const host = String(hostname || "").toLowerCase();
  const labels = host.split(".");
  if (labels.length < 2 || /^[\d.]+$/.test(host) || host.includes(":")) return [""];
  const out = [""];
  for (let i = 0; i <= labels.length - 2; i++) {
    const domain = labels.slice(i).join(".");
    out.push(domain, `.${domain}`);
  }
  return out;
}

/** Expires tracker cookies of the given categories on the host and parent domains. */
export function clearTrackerCookies(categories, doc, hostname) {
  const names = String(doc.cookie || "")
    .split(";")
    .map((part) => part.split("=")[0].trim())
    .filter((name) => name && isTrackerCookie(name, categories));
  for (const name of names) {
    for (const domain of cookieDomains(hostname)) {
      const domainPart = domain ? `; domain=${domain}` : "";
      doc.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/${domainPart}`;
    }
  }
  return names;
}
