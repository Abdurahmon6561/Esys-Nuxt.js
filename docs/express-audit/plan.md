# Express audit tool — plan (2026-12-06)

Free one-page SEO check on /tools that turns "проверка сайта" searchers into
leads for our services. Reference: vexora.uz/audit (35 checks, 7 groups,
PSI + AI conclusions, score 35/25/40, 30-min cache).

## What we do better than the reference

- **No AI guesses.** Every check has a fixed, reviewed "why it matters" + "how
  to fix" text in ru/uz/en. Deterministic, instant, no hallucinated advice.
- **Progressive results.** HTML checks (~3-8 s) render first; PageSpeed
  (~20-40 s) streams in after. Reference blocks the whole report on PSI.
- **Priority list.** Top fixes sorted by weight (critical ×3) on top of the
  report, so the owner knows what to fix first.
- **Extra checks:** HSTS, mixed content, redirect chain length, server
  response time, www/non-www consistency, sitemap XML validity, X-Robots-Tag,
  JSON-LD parse errors, hreflang self-reference.
- **Shareable link** `?url=` re-runs/opens the cached report; **print/PDF**
  via print stylesheet; **copy link**.
- **Lead form inside the report** (name + phone/Telegram) that sends the URL,
  score and failed checks to Telegram and `pricing_leads` (source
  `express_audit`) — the sales call starts with context.
- Each failed check links to the matching service (support / websites).

## Architecture

Backend owns fetching (SSRF guard, PSI key already live there):

- admin.esys `App\Services\Seo\ExpressAudit\*`
  - `AuditUrl` — normalize input (`example.uz` → `https://example.uz/`).
  - `SiteProbe` — vetted fetches: page (PageFetcher), http→https probe,
    www↔apex probe, robots.txt, sitemap, favicon.
  - `PageChecks` — pure: facts → list of checks
    `{id, group, status: good|warn|fail|info|skipped, critical, value}`.
  - `ExpressAuditor` — orchestrates, caches 30 min per URL.
- `POST /api/v1/audit/page`, `POST /api/v1/audit/speed`, `POST /api/v1/audit/lead`
  (BasicAuth group, throttle by X-Client-IP: 10 audits/h, 5 leads/min).
- PSI: existing `PageSpeedClient`, mobile, localized Lighthouse strings.
- Nuxt proxy allows the 3 POST paths, validates body size, forwards IP.

Score (frontend, pure + tested): 35% Lighthouse performance, 25% Lighthouse
SEO, 40% our checks (good=1, warn=0.5, fail=0; critical weight 3; info and
skipped excluded). No PSI → checks only. 85+ good, 50-84 average, <50 poor.

## Page (/tools/proverka-sayta, /uz/tools/saytni-tekshirish, /en/tools/website-seo-checker)

Primary keyword "проверка сайта" (140/mo UZ, the largest in the cluster),
secondary "анализ сайта", "проверить сайт онлайн", "seo анализ сайта",
"скорость сайта", "аудит сайта".

1. Hero: H1 + form + trust line (free, no sign-up, ~1 min).
2. Live progress checklist while running.
3. Report: score ring + 3 sub-scores, priority fixes, groups with statuses,
   "only problems" filter, speed metrics (lab + CrUX), lead form, actions.
4. What we check (7 groups) · How to read the score · Express vs full audit ·
   FAQ (FAQPage) · related services. JSON-LD: WebApplication + Breadcrumb + FAQ.
5. Tools hub card, footer, sitemap lastmod, tools registry.

## Steps

1. Backend services + tests (checks pure unit tests, URL normalize, guard).
2. Routes, throttles, lead endpoint + LeadNotifier source.
3. Nuxt proxy + score util + tests.
4. Page + components + i18n ru/uz/en (SEO copy).
5. Hub/footer/sitemap wiring, build, browser check.
6. /impeccable critique → fix all findings.
7. Commit both repos (deploy only when asked).
