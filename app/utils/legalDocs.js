// Public legal documents served by the backend at legal/{type}. Pages live
// under /site-builder/{doc} (the documents belong to the site-builder product).
export const LEGAL_DOC_SLUGS = ["terms", "privacy", "cookies", "subprocessors", "ai-terms"];

export const LEGAL_TIME_ZONE = "Asia/Tashkent";

export const isLegalDoc = (slug) =>
  typeof slug === "string" && LEGAL_DOC_SLUGS.includes(slug);

/** ru is the unprefixed default locale. */
export function legalDocPath(locale, slug, version) {
  const prefix = locale && locale !== "ru" ? `/${locale}` : "";
  const base = `${prefix}/site-builder/${slug}`;
  return version === undefined || version === null ? base : `${base}/v/${version}`;
}

const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: LEGAL_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** ISO string -> "dd.mm.yyyy" in Asia/Tashkent, "" when missing/invalid. */
export function formatLegalDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return formatter.format(date).replaceAll("/", ".");
}

export function isFutureDate(value, now = new Date()) {
  if (!value) return false;
  const time = new Date(value).getTime();
  return !Number.isNaN(time) && time > now.getTime();
}

/** Maps an API failure status to the page error: 404 stays 404, anything else is a 503. */
export const resolveLegalError = (status) => (Number(status) === 404 ? 404 : 503);

export function legalPageError(error) {
  const statusCode = resolveLegalError(error?.statusCode ?? error?.status);
  return {
    statusCode,
    statusMessage: statusCode === 404 ? "Not Found" : "Service Unavailable",
    fatal: true,
  };
}
