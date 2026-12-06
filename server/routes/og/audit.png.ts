// og:image for shared express-audit links (/tools/website-seo-checker?url=…).
// Renders from the backend's cached result for that URL (30 min there too);
// any failure falls back to the site-wide preview image.
import sharp from "sharp";
import ru from "../../../i18n/locales/ru.json";
import en from "../../../i18n/locales/en.json";
import uz from "../../../i18n/locales/uz.json";
import {
  auditOgSummary,
  buildAuditOgSvg,
  loadOgFonts,
  type OgFonts,
  type OgLabels,
} from "../../lib/audit-og.ts";

const MESSAGES = { ru, en, uz } as const;
type OgLocale = keyof typeof MESSAGES;
const TTL_SECONDS = 1800;
const PAGE_TIMEOUT_MS = 8000;
// Cache-only lookup on the backend: answers fast or not at all.
const SPEED_TIMEOUT_MS = 3000;
// Link-preview crawlers fetch once per share; this caps forged-URL floods.
const isOgRateLimited = createRateLimiter(60_000, 10);

let fontsPromise: Promise<OgFonts> | undefined;
function ogFonts(): Promise<OgFonts> {
  fontsPromise ??= (async () => {
    const assets = useStorage("assets:server");
    const [bold, semi] = await Promise.all([
      assets.getItemRaw<Uint8Array>("fonts/Montserrat-Bold.ttf"),
      assets.getItemRaw<Uint8Array>("fonts/Montserrat-SemiBold.ttf"),
    ]);
    if (!bold || !semi) throw new Error("OG fonts missing from server assets");
    return loadOgFonts(new Uint8Array(bold), new Uint8Array(semi));
  })().catch((error) => {
    fontsPromise = undefined;
    throw error;
  });
  return fontsPromise;
}

function ogLabels(locale: OgLocale): OgLabels {
  const audit = MESSAGES[locale].tools.audit;
  // "Ошибки: {fail} · Внимание: {warn} · В порядке: {good}" → per-status labels.
  const status = { fail: "", warn: "", good: "" };
  for (const match of audit.report.summary.matchAll(/([^·]+?):\s*\{(fail|warn|good)\}/g)) {
    status[match[2] as keyof typeof status] = match[1].trim();
  }
  return {
    tool: audit.breadcrumb,
    bands: audit.report.bands,
    status,
    cta: audit.og.cta,
    path: "esys.pro/tools/website-seo-checker",
  };
}

async function renderAuditOg(url: string, locale: OgLocale, clientIp: string): Promise<string | null> {
  const config = useRuntimeConfig();
  const apiUrl = config.public.apiUrl;
  if (!apiUrl || !config.apiUsername || !config.apiPassword) return null;

  const headers: Record<string, string> = {
    Authorization: `Basic ${Buffer.from(`${config.apiUsername}:${config.apiPassword}`).toString("base64")}`,
    "Content-Type": "application/json",
    "Content-Language": locale,
  };
  if (clientIp && clientIp !== "unknown") headers["X-Client-IP"] = clientIp;

  const post = <T>(path: string, body: Record<string, unknown>, timeout: number) =>
    $fetch<T>(`${apiUrl}${path}`, { method: "POST", body, headers, timeout }).catch(() => null);

  const [page, speed] = await Promise.all([
    post<{ final_url?: string; checks?: unknown[]; error?: string }>("audit/page", { url }, PAGE_TIMEOUT_MS),
    // cached_only: a preview must never start (and pay for) a PageSpeed run.
    post<{ lab?: unknown; field?: unknown; error?: string }>("audit/speed", { url, locale, cached_only: true }, SPEED_TIMEOUT_MS),
  ]);
  if (!page || page.error || !page.final_url || !Array.isArray(page.checks)) return null;

  const summary = auditOgSummary(
    page as never,
    speed && !speed.error && speed.lab ? (speed as never) : null,
  );
  const svg = buildAuditOgSvg(summary, ogLabels(locale), await ogFonts());
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  return png.toString("base64");
}

// Cached as base64: Nitro's cache storage serialises JSON, not Buffers.
const cachedAuditOg = defineCachedFunction(renderAuditOg, {
  name: "audit-og",
  maxAge: TTL_SECONDS,
  getKey: (url: string, locale: OgLocale) => `${locale}:${url.toLowerCase()}`,
  // Failures (null) must not stick for 30 minutes.
  validate: (entry) => typeof entry.value === "string",
});

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const url = typeof query.url === "string" ? query.url.trim().slice(0, 2048) : "";
  const locale: OgLocale = query.l === "en" || query.l === "uz" ? query.l : "ru";
  const fallback = () => sendRedirect(event, "/og-image.png", 302);

  // Any non-blank URL-ish text (IDN domains included); the backend validates.
  if (!url || !/^[^\s<>"'`]+$/u.test(url)) return fallback();

  const ip = resolveClientIp(getRequestHeaders(event), getRequestIP(event));
  if (isOgRateLimited(ip)) return fallback();

  let image: string | null = null;
  try {
    image = await cachedAuditOg(url, locale, ip);
  } catch (error) {
    console.error("audit og render failed", (error as Error).message);
  }
  if (!image) return fallback();

  setResponseHeaders(event, {
    "Content-Type": "image/png",
    "Cache-Control": `public, max-age=${TTL_SECONDS}, s-maxage=${TTL_SECONDS}`,
  });
  return Buffer.from(image, "base64");
});
