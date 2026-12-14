import { defineSitemapEventHandler } from "#imports";
import type { SitemapUrlInput } from "#sitemap/types";
import { staticPageEntries } from "../../utils/static-page-lastmod";
import { sitemapAlternatives } from "../../utils/sitemap-alternates";
import { LEGAL_DOC_SLUGS, legalDocPath } from "../../../app/utils/legalDocs.js";

const LEGAL_LOCALES = ["ru", "uz", "en"];
type LegalDocResponse = { data?: { locale?: string; published_at?: string } };

// services/sitemap rows: one per published locale+alias pair, with the
// service's other published translations pre-grouped by the backend.
type ServiceSitemapRow = {
  locale: string;
  alias: string;
  updated_at?: string;
  alternates?: Record<string, string>;
};

const localizedLoc = (section: string) => (locale: string, alias: string) =>
  locale === "ru" ? `/${section}/${alias}` : `/${locale}/${section}/${alias}`;
const serviceLoc = localizedLoc("services");
const portfolioLoc = localizedLoc("portfolio");
const blogLoc = localizedLoc("blog");

// Feeds dynamic blog/portfolio URLs into @nuxtjs/sitemap.
// Uses server-only Basic Auth credentials - never exposed to the client.
export default defineSitemapEventHandler(
  async (): Promise<SitemapUrlInput[]> => {
    const config = useRuntimeConfig();
    const apiUrl = config.public.apiUrl;

    if (!apiUrl || !config.apiUsername || !config.apiPassword) {
      console.error("Sitemap: API url or credentials are not configured");
      return staticPageEntries();
    }

    const credentials = Buffer.from(
      `${config.apiUsername}:${config.apiPassword}`,
    ).toString("base64");

    // services/sitemap and portfolio/sitemap rows: one per published,
    // indexable, self-canonical locale+alias pair with published alternates.
    // They deliberately skip _i18nTransform: it would expand each URL into
    // every locale, including untranslated ones.
    const fetchLocalizedEntries = async (
      endpoint: string,
      toLoc: (locale: string, alias: string) => string,
    ): Promise<SitemapUrlInput[]> => {
      try {
        const rows = await $fetch<ServiceSitemapRow[]>(`${apiUrl}${endpoint}`, {
          headers: { Authorization: `Basic ${credentials}` },
        });
        return (rows ?? []).map((row) => ({
          loc: toLoc(row.locale, row.alias),
          lastmod: row.updated_at,
          alternatives: sitemapAlternatives(row.alternates, toLoc),
        }));
      } catch (error) {
        console.error(`Sitemap: failed to fetch ${endpoint}`, error);
        return [];
      }
    };

    // Current version of each legal document, one entry per locale that has
    // its own text. The API falls back (requested -> uz -> ru), so a locale
    // counts only when the served locale matches. Archived /v/ pages are noindex.
    const fetchLegalEntries = async (): Promise<SitemapUrlInput[]> => {
      const entries: SitemapUrlInput[] = [];
      for (const slug of LEGAL_DOC_SLUGS) {
        const found = await Promise.all(
          LEGAL_LOCALES.map(async (locale) => {
            try {
              const res = await $fetch<LegalDocResponse>(`${apiUrl}legal/${slug}`, {
                headers: { Authorization: `Basic ${credentials}`, "Content-Language": locale },
              });
              return res?.data?.locale === locale
                ? { locale, lastmod: res.data.published_at }
                : null;
            } catch {
              return null;
            }
          }),
        );
        const present = found.filter((f): f is { locale: string; lastmod: string | undefined } => !!f);
        const alternatives = [
          ...(present.some((p) => p.locale === "ru")
            ? [{ hreflang: "x-default", href: legalDocPath("ru", slug) }]
            : []),
          ...present.map((p) => ({ hreflang: p.locale, href: legalDocPath(p.locale, slug) })),
        ];
        for (const p of present) {
          entries.push({ loc: legalDocPath(p.locale, slug), lastmod: p.lastmod, alternatives });
        }
      }
      return entries;
    };

    const [legalEntries, blogEntries, portfolioEntries, serviceEntries, pricingEntries] = await Promise.all([
      fetchLegalEntries(),
      fetchLocalizedEntries("blog/sitemap", blogLoc),
      fetchLocalizedEntries("portfolio/sitemap", portfolioLoc),
      fetchLocalizedEntries("services/sitemap", serviceLoc),
      fetchLocalizedEntries("pricing/sitemap", (locale) => locale === "ru" ? "/pricing" : `/${locale}/pricing`),
    ]);

    // Listing pages come from app sources without a lastmod; the module's
    // `defaults` is not applied to the i18n multi-sitemaps. Emit a bare
    // entry per listing whose lastmod is its newest item - it merges with the
    // app-source entry on the same loc. Home gets the newest item overall.
    const newestByLoc = new Map<string, string>();
    const bump = (loc: string, lastmod?: string) => {
      if (!lastmod) return;
      const current = newestByLoc.get(loc);
      if (!current || Date.parse(lastmod) > Date.parse(current)) {
        newestByLoc.set(loc, lastmod);
      }
    };
    const listingLoc = (locale: string, section: string) =>
      locale === "ru" ? `/${section}` : `/${locale}/${section}`;
    const homeLoc = (locale: string) => (locale === "ru" ? "/" : `/${locale}`);
    const sections: [string, SitemapUrlInput[]][] = [
      ["blog", blogEntries],
      ["portfolio", portfolioEntries],
      ["services", serviceEntries],
    ];
    for (const [section, entries] of sections) {
      for (const entry of entries) {
        const loc = String(entry.loc);
        const locale = /^\/(en|uz)\//.exec(loc)?.[1] ?? "ru";
        const lastmod = entry.lastmod ? String(entry.lastmod) : undefined;
        bump(listingLoc(locale, section), lastmod);
        bump(homeLoc(locale), lastmod);
      }
    }
    const listingEntries: SitemapUrlInput[] = [...newestByLoc].map(
      ([loc, lastmod]) => ({ loc, lastmod }),
    );

    return [
      ...blogEntries,
      ...portfolioEntries,
      ...serviceEntries,
      ...pricingEntries,
      ...legalEntries,
      ...listingEntries,
      ...staticPageEntries(),
    ];
  },
);
