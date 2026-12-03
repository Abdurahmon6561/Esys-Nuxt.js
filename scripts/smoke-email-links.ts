// Usage: npm run smoke [-- https://esys.pro]   (or SMOKE_BASE_URL=...)
// Exit code 1 when any page fails, so deploy.sh can gate on it.
import { checkPage, smokeUrls } from "./smoke/email-links.ts";

const base = process.argv[2] || process.env.SMOKE_BASE_URL || "https://esys.pro";
const TIMEOUT_MS = 30_000;

async function check(url: string): Promise<string[]> {
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": "esys-smoke/1.0" },
    });
    return checkPage(response.status, await response.text());
  } catch (error) {
    return [`fetch failed: ${(error as Error).message}`];
  }
}

const urls = smokeUrls(base);
const results = await Promise.all(urls.map(async (url) => ({ url, problems: await check(url) })));
const failed = results.filter((result) => result.problems.length > 0);

for (const { url, problems } of failed) {
  console.error(`✗ ${url}: ${problems.join("; ")}`);
}
console.log(`${failed.length ? "✗" : "✓"} email smoke: ${urls.length - failed.length}/${urls.length} pages OK (${base})`);
process.exit(failed.length ? 1 : 0);
