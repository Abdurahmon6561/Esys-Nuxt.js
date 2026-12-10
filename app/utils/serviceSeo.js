// Localized service URL path: ru (default locale) is unprefixed.
export const servicePath = (locale, alias) =>
  locale === "ru" ? `/services/${alias}` : `/${locale}/services/${alias}`;

// Canonical for a service detail page: backend-resolved (self URL unless an
// editor set one), then the stored field, then the page's own URL.
export const serviceCanonical = (seo, siteUrl, path) =>
  seo?.resolved?.canonical || seo?.canonical || `${siteUrl}${path}`;
