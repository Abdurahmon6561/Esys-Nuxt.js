// Backend host serving CMS images — allowed through ipx for resize/WebP.
const apiHost = process.env.NUXT_PUBLIC_API_URL
  ? new URL(process.env.NUXT_PUBLIC_API_URL).hostname
  : undefined;

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },

  app: {
    pageTransition: { name: "page", mode: "out-in" },
    layoutTransition: { name: "layout", mode: "out-in" },
    head: {
      // Theme before first paint: the stored choice, else the OS preference.
      // Pages are swr-cached and shared, so the theme cannot be rendered on the
      // server from a cookie; this inline script sets data-theme and paints
      // the ground color before any CSS arrives (no flash in dev or on slow
      // connections). Keep the ground colors in sync with assets/css/theme.css.
      script: [
        {
          key: "theme-init",
          tagPosition: "head",
          innerHTML:
            "(function(){var d=document.documentElement,t;try{t=localStorage.getItem('esys-theme')}catch(e){}" +
            "if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';" +
            "d.setAttribute('data-theme',t);d.style.background=t==='light'?'#f3f5f9':'#05051a'})()",
        },
      ],
      link: [
        { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
        { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
      meta: [
        { name: "theme-color", content: "#f3f5f9", media: "(prefers-color-scheme: light)" },
        { name: "theme-color", content: "#05051a", media: "(prefers-color-scheme: dark)" },
      ],
    },
  },
  devServer: {
    port: 6561,
    host: "localhost",
  },

  css: ["~/assets/css/theme.css"],

  modules: [
    "@nuxtjs/i18n",
    "@nuxtjs/sitemap",
    "@nuxt/fonts",
    "@nuxt/image",
  ],

  image: {
    // CMS images come full-size from the backend; ipx serves resized WebP
    // variants (srcset) instead. PageSpeed flagged ~1.4MB of savings here.
    domains: apiHost ? [apiHost] : [],
    quality: 75,
  },

  fonts: {
    families: [
      // Self-hosted at build time — no runtime request to Google.
      // Montserrat instead of Poppins: the site is RU-default and Poppins has
      // no Cyrillic subset. Subsets must be listed explicitly — the module
      // defaults to latin-only.
      {
        name: "Montserrat",
        provider: "google",
        weights: [400, 500, 600, 700],
        subsets: ["cyrillic-ext", "cyrillic", "latin-ext", "latin"],
      },
    ],
    defaults: {
      // @nuxt/fonts v1 derives real metrics from the font files and emits a
      // metric-override fallback face (size-adjust/ascent-override), which
      // removes the FOUT layout shift on desktop (CLS 0.204 → <0.1).
      fallbacks: { "sans-serif": ["Arial"] },
    },
  },

  site: {
    url: process.env.NUXT_PUBLIC_SITE_URL || "https://esys.pro",
    name: "Evolution Systems",
  },

  sitemap: {
    // Dynamic blog/portfolio URLs come from the server endpoint
    sources: ["/api/__sitemap__/urls"],
    // The sitemap lists only canonical URLs we want indexed. /privacy renders
    // `noindex, follow`, so it must not be advertised here (all locales).
    exclude: ["/privacy", "/en/privacy", "/uz/privacy", "/pricing-preview", "/en/pricing-preview", "/uz/pricing-preview",
      "/site-builder/report", "/en/site-builder/report", "/uz/site-builder/report"],
  },

  i18n: {
    // Absolute URLs for hreflang alternates + canonical
    baseUrl: process.env.NUXT_PUBLIC_SITE_URL || "https://esys.pro",
    langDir: "locales",
    strategy: "prefix_except_default",
    locales: [
      { code: "en", iso: "en", name: "En", file: "en.json" },
      { code: "uz", iso: "uz", name: "Uz", file: "uz.json" },
      { code: "ru", iso: "ru", name: "Ру", file: "ru.json" },
    ],
    defaultLocale: "ru",
    // detectBrowserLanguage defaults to ON in @nuxtjs/i18n v10, so it must be
    // disabled explicitly. The server-side root redirect (/ → /en for non-ru
    // Accept-Language) doubled TTFB and sent Googlebot (US crawls) to /en on
    // every visit. `/` now always serves the ru default; visitors switch via
    // the navbar, which keeps the locale in the URL prefix.
    detectBrowserLanguage: false,
    // Bundle all locale messages into the build. @nuxtjs/i18n v10 lazy-loads
    // each locale from a /_i18n/{code}/messages.json Nitro endpoint by default;
    // prerendering /about and /privacy fetches that endpoint before the i18n
    // server context is initialized → 500 "Nuxt I18n server context has not
    // been set up yet" + missing-key warnings. Three small locales, static
    // marketing site — bundling is cheaper than the runtime endpoint.
    lazy: false,
    bundle: {
      // Keep all messages, including nested objects used by dynamic routes and
      // client-only components. The default optimizer drops keys it thinks are
      // unused, which breaks strings like portfolioDetail.lightbox.* that are
      // only referenced inside UiLightbox.
      optimizeTranslationDirective: false,
    },
  },

  nitro: {
    storage: {
      // Production runs under pm2 cluster mode: with the default in-memory
      // driver every worker kept its own copy of each swr page, so edits
      // surfaced worker by worker (hours for low-traffic pages) and a purge
      // reached only the worker that received it. A shared fs store fixes
      // both. It lives in .output/, so every build/deploy starts with an
      // empty cache and never serves HTML pointing at deleted _nuxt chunks.
      cache: { driver: "fs", base: ".output/cache" },
      sitemap: { driver: "fs", base: ".output/sitemap-cache" },
    },
  },

  hooks: {
    "build:manifest"(manifest) {
      // These imports have explicit visibility/idle/interaction gates. Nuxt's
      // automatic hints otherwise fetch them on every route before those gates.
      for (const [id, chunk] of Object.entries(manifest)) {
        if (
          /node_modules\/(?:three|gsap|@paper-design\/shaders)\//.test(id) ||
          /components\/(?:ConsultantWidget|contact\/Modal)\.vue/.test(id)
        ) {
          chunk.prefetch = false;
          chunk.preload = false;
        }
      }
    },
    // The sitemap module adds a string redirect after top-level routeRules are
    // resolved, which Nitro normalizes to 307. Override that generated rule.
    "nitro:config"(nitroConfig) {
      nitroConfig.routeRules ||= {};
      nitroConfig.routeRules["/sitemap.xml"] = {
        redirect: { to: "/sitemap_index.xml", statusCode: 301 },
      };
    },
  },

  // SSR-safe: tree-shakes GSAP plugins not imported. Without this, Vite
  // emits GSAP's ESM/CJS interop in a shape that breaks on the server.
  build: {
    transpile: ["gsap"],
  },

  routeRules: {
    // Blog is open to AI crawlers: drop the global noai opt-out here.
    // Posts are also cached SSR (purged by the admin on edits, see swr below).
    "/blog/**": { headers: { "X-Robots-Tag": "all" }, swr: 300 },
    "/en/blog/**": { headers: { "X-Robots-Tag": "all" }, swr: 300 },
    "/uz/blog/**": { headers: { "X-Robots-Tag": "all" }, swr: 300 },
    // Express audit launched on 2026-12-06 with localized slugs, moved to one
    // English slug the same day.
    "/tools/proverka-sayta": { redirect: { to: "/tools/website-seo-checker", statusCode: 301 } },
    "/uz/tools/saytni-tekshirish": { redirect: { to: "/uz/tools/website-seo-checker", statusCode: 301 } },
    "/**": {
      headers: {
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "SAMEORIGIN",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
        "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
        "Cross-Origin-Opener-Policy": "same-origin",
        // Non-standard opt-out honoured by some AI scrapers; search engines ignore it.
        "X-Robots-Tag": "noai, noimageai",
        // script-src is the directive that matters for XSS; 'unsafe-inline'
        // is required by Nuxt's inline payload script. img/connect stay
        // broad-https for analytics beacons and CMS media.
        "Content-Security-Policy": [
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://mc.yandex.ru https://mc.yandex.com https://static.cloudflareinsights.com",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob: https:",
          "font-src 'self' data:",
          "connect-src 'self' https: wss:",
          "frame-src 'self' https://www.googletagmanager.com https://td.doubleclick.net https://mc.yandex.ru https://mc.yandex.com",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
          "frame-ancestors 'self'",
        ].join("; "),
      },
    },
    // Fully static content, no API fetch. Cached SSR rather than prerender:
    // prerendered HTML is served as a public asset *before* server middleware,
    // which would let AI crawlers past block-ai-crawlers.ts.
    "/about": { swr: 86400 },
    "/en/about": { swr: 86400 },
    "/uz/about": { swr: 86400 },
    "/privacy": { swr: 86400 },
    "/en/privacy": { swr: 86400 },
    "/uz/privacy": { swr: 86400 },
    // Backend-driven pages - cache briefly instead of hitting the API every
    // request. Every locale prefix needs its own rule: "/services/**" never
    // matched /en/... or /uz/..., which rendered uncached (TTFB 1.2-1.8s).
    // Home has no purge path, so CMS changes show up within 5 minutes.
    "/": { swr: 300 },
    "/en": { swr: 300 },
    "/uz": { swr: 300 },
    "/blog": { swr: 300 },
    "/en/blog": { swr: 300 },
    "/uz/blog": { swr: 300 },
    "/portfolio": { swr: 300 },
    "/en/portfolio": { swr: 300 },
    "/uz/portfolio": { swr: 300 },
    "/portfolio/**": { swr: 300 },
    "/en/portfolio/**": { swr: 300 },
    "/uz/portfolio/**": { swr: 300 },
    "/services": { swr: 300 },
    "/en/services": { swr: 300 },
    "/uz/services": { swr: 300 },
    "/services/**": { swr: 300 },
    "/en/services/**": { swr: 300 },
    "/uz/services/**": { swr: 300 },
    // Purged by admin on publish/rollback/recovery. Errors (unpublished
    // locale -> 404) are never cached by Nitro. Preview stays uncached.
    "/pricing": { swr: 300 },
    // Legal documents (current + archived versions), see pages/site-builder.
    "/site-builder/**": { swr: 300 },
    "/en/site-builder/**": { swr: 300 },
    "/uz/site-builder/**": { swr: 300 },
    // Complaint form: query-prefilled and noindex, never cached.
    "/site-builder/report": { swr: false },
    "/en/site-builder/report": { swr: false },
    "/uz/site-builder/report": { swr: false },
    "/en/pricing": { swr: 300 },
    "/uz/pricing": { swr: 300 },
  },

  runtimeConfig: {
    // Private keys (only available on server-side)
    apiUsername: process.env.NUXT_API_USERNAME,
    apiPassword: process.env.NUXT_API_PASSWORD,
    // Shared secret for POST /api/__cache/invalidate (admin backend purges
    // the swr SSR cache after content writes). Empty = endpoint disabled.
    cacheInvalidateToken: process.env.NUXT_CACHE_INVALIDATE_TOKEN || "",
    // Public keys (exposed to client-side)
    public: {
      apiUrl: process.env.NUXT_PUBLIC_API_URL,
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL,
      consultantKey: process.env.NUXT_PUBLIC_CONSULTANT_KEY,
      // Yandex Metrika counter id — analytics disabled when empty
      metrikaId: process.env.NUXT_PUBLIC_METRIKA_ID || "",
      // Google tag id (G-… for GA4 or AW-… for Ads) — disabled when empty
      gtagId: process.env.NUXT_PUBLIC_GTAG_ID || "",
      // Abuse mailbox shown on the complaint form
      abuseEmail: process.env.NUXT_PUBLIC_ABUSE_EMAIL || "abuse@esys.pro",
    },
  },
});
