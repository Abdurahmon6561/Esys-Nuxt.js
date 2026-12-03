// Live-site check that contact emails reach crawlers as real mailto: links.
// Cloudflare Email Address Obfuscation rewrites them to
// /cdn-cgi/l/email-protection#<hex>, a 404 for crawlers (see
// server/utils/email-obfuscation.ts for the fix this guards).

export const SMOKE_PATHS: readonly string[] = [
  "/", "/en", "/uz",
  "/contact", "/en/contact", "/uz/contact",
  "/services", "/en/services", "/uz/services",
  "/blog", "/en/blog", "/portfolio", "/en/portfolio",
  "/en/about", "/en/pricing", "/en/tools",
];

const FORBIDDEN = ["/cdn-cgi/l/email-protection", "data-cfemail"];

export function checkPage(status: number, html: string): string[] {
  if (status !== 200) return [`HTTP ${status}`];

  const found = FORBIDDEN.filter((pattern) => html.includes(pattern)).map(
    (pattern) => `contains ${pattern}`,
  );
  const missingMailto = html.includes('href="mailto:') ? [] : ['no href="mailto:" link'];

  return [...found, ...missingMailto];
}

export function smokeUrls(base: string, paths: readonly string[] = SMOKE_PATHS): string[] {
  const root = base.replace(/\/+$/, "");
  return paths.map((path) => `${root}${path}`);
}
