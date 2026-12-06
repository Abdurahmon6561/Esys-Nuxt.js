<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import { GROUP_CHECK_COUNTS, GROUP_ORDER, displayHost, scoreBand } from "../../utils/audit/score.ts";

defineI18nRoute({
  paths: {
    ru: "/tools/website-seo-checker",
    uz: "/tools/website-seo-checker",
    en: "/tools/website-seo-checker",
  },
});

const ALTERNATE_PATHS = {
  ru: "/tools/website-seo-checker",
  uz: "/uz/tools/website-seo-checker",
  en: "/en/tools/website-seo-checker",
};
const SERVICE_LINKS = ["support", "websites"] as const;
// Hero preview: real runs of this tool on esys.pro per locale (2026-12-06:
// PageSpeed 100/100, LCP 1.1 s; title ru 61 / en 64 chars = warn, uz 60 = good).
// Re-run the audit and recapture the screenshots before changing.
type SampleStatus = "good" | "warn";
const SAMPLES: Record<string, { titleLength: number; titleStatus: SampleStatus; lcp: string; h1: { left: string; width: string } }> = {
  ru: { titleLength: 61, titleStatus: "warn", lcp: "1,1 сек", h1: { left: "17.5%", width: "65%" } },
  en: { titleLength: 64, titleStatus: "warn", lcp: "1.1 s", h1: { left: "19.5%", width: "61%" } },
  uz: { titleLength: 60, titleStatus: "good", lcp: "1,1 s", h1: { left: "22.5%", width: "55%" } },
};
const SAMPLE_SCORE = 100;

const { t, tm, rt, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const localePath = useLocalePath();
const config = useRuntimeConfig();
const siteUrl = config.public.siteUrl || "https://esys.pro";

usePageAlternates(() => ALTERNATE_PATHS);

const tool = findTool("audit");
const sample = computed(() => SAMPLES[locale.value] ?? SAMPLES.ru);
const sampleLocale = computed(() => (locale.value in SAMPLES ? locale.value : "ru"));
const SAMPLE_IDS = ["h1", "title_length", "sitemap", "og_image", "lcp"] as const;
const sampleRows = computed(() => [
  { id: "h1", status: "good" },
  { id: "title_length", status: sample.value.titleStatus },
  { id: "sitemap", status: "good" },
  { id: "og_image", status: "good" },
  { id: "lcp", status: "good" },
]);
// Pins sit over the screenshot; positions are % of the 16:10 screen.
const samplePins = computed(() => [
  { key: "title", label: `title · ${sample.value.titleLength}`, status: sample.value.titleStatus, box: false, style: { left: "4%", top: "13%" } },
  { key: "h1", label: "h1", status: "good", box: true, style: { ...sample.value.h1, top: "31.5%", height: "17%" } },
  { key: "lcp", label: `LCP ${sample.value.lcp}`, status: "good", box: false, style: { left: "61%", top: "70%" } },
]);

// After a check the hero shows the visitor's own site: Lighthouse desktop
// screenshot in the laptop, their score and the same five rows. Until that
// screenshot arrives (or if it never does) the esys.pro example stays.
const visitor = computed(() => {
  const page = audit.page.value;
  const shot = audit.desktopShot.value;
  if (!page || !shot) return null;
  const score = audit.score.value;
  const byId = new Map(audit.checks.value.map((check) => [check.id, check.status]));
  return {
    shot,
    host: displayHost(page.final_url),
    score,
    band: score === null ? null : scoreBand(score),
    rows: SAMPLE_IDS.map((id) => ({ id, status: byId.get(id) ?? "pending" })),
  };
});
const showcaseScore = computed(() => (visitor.value ? visitor.value.score : SAMPLE_SCORE));
const showcaseBand = computed(() => (visitor.value ? visitor.value.band : "good"));
const showcaseRows = computed(() => (visitor.value ? visitor.value.rows : sampleRows.value));
const updatedLabel = computed(() => formatBlogDate(tool.updatedAt, locale.value));
const audit = useExpressAudit();
const input = ref(typeof route.query.url === "string" ? route.query.url.slice(0, 2048) : "");
const resultsEl = ref<HTMLElement | null>(null);
// Group under the pointer in the check list; its segment in the map lights up.
const activeGroup = ref<string | null>(null);
const formEl = ref<HTMLElement | null>(null);

const running = computed(() => audit.phase.value === "running");
const progressHost = computed(() => displayHost(/^https?:\/\//i.test(audit.target.value) ? audit.target.value : `https://${audit.target.value}`));
const faqItems = computed(() =>
  (tm("tools.audit.faq.items") as { q: unknown; a: unknown }[]).map((item) => ({
    q: rt(item.q as string),
    a: rt(item.a as string),
  })),
);
const scoringItems = computed(() =>
  (tm("tools.audit.scoring.items") as { title: unknown; text: unknown }[]).map((item) => ({
    title: rt(item.title as string),
    text: rt(item.text as string),
  })),
);

async function start() {
  const value = input.value.trim();
  const ok = audit.run(value);
  if (audit.phase.value === "running") {
    router.replace({ query: { ...route.query, url: value } });
    await nextTick();
    resultsEl.value?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  await ok;
}

function again() {
  audit.reset();
  input.value = "";
  const { url: _url, ...query } = route.query;
  router.replace({ query });
  formEl.value?.scrollIntoView({ behavior: "smooth", block: "center" });
  nextTick(() => document.getElementById("audit-url")?.focus());
}

function scrollToForm() {
  formEl.value?.scrollIntoView({ behavior: "smooth", block: "center" });
  nextTick(() => document.getElementById("audit-url")?.focus({ preventScroll: true }));
}

function scrollToLead() {
  if (audit.page.value) {
    document.getElementById("audit-lead-title")?.scrollIntoView({ behavior: "smooth", block: "center" });
  } else {
    useContactModal().open();
  }
}

// Shared report links (?url=) re-run the audit; results are cached server-side.
onMounted(() => {
  if (input.value) start();
});

// Shared report links (?url=) get their own preview: the checked host in the
// title and a server-rendered image with that site's result. <title> and the
// canonical stay on the tool page.
const sharedUrl = computed(() => (typeof route.query.url === "string" ? route.query.url.trim().slice(0, 2048) : ""));
const sharedHost = computed(() => {
  if (!sharedUrl.value) return "";
  const host = displayHost(/^https?:\/\//i.test(sharedUrl.value) ? sharedUrl.value : `https://${sharedUrl.value}`);
  return host.slice(0, 80);
});
const ogTitle = () => (sharedHost.value ? t("tools.audit.og.title", { host: sharedHost.value }) : t("tools.audit.seo.title"));
const ogDescription = () =>
  sharedHost.value ? t("tools.audit.og.description", { host: sharedHost.value }) : t("tools.audit.seo.description");
const sharedOgImage = computed(() =>
  sharedHost.value
    ? `${siteUrl}/og/audit.png?${new URLSearchParams({ url: sharedUrl.value, l: locale.value }).toString()}`
    : null,
);

useSeoMeta({
  title: () => t("tools.audit.seo.title"),
  description: () => t("tools.audit.seo.description"),
  ogTitle,
  ogDescription,
  ogUrl: () => (sharedHost.value ? `${siteUrl}${route.path}?${new URLSearchParams({ url: sharedUrl.value }).toString()}` : `${siteUrl}${route.path}`),
  ogImage: () => sharedOgImage.value ?? `${siteUrl}/og-image.png`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  twitterCard: "summary_large_image",
  twitterTitle: ogTitle,
  twitterDescription: ogDescription,
  twitterImage: () => sharedOgImage.value ?? `${siteUrl}/og-image.png`,
});

const pageJsonLd = computed(() => {
  const pageUrl = `${siteUrl}${route.path}`;
  const homePath = localePath("/");
  return JSON.stringify([
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: t("tools.audit.title"),
      description: t("tools.audit.seo.description"),
      url: pageUrl,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "SEO",
      operatingSystem: "Any",
      inLanguage: locale.value,
      dateModified: tool.updatedAt,
      featureList: GROUP_ORDER.map((group) => t(`tools.audit.groups.${group}`)),
      isPartOf: { "@id": websiteId(siteUrl) },
      provider: { "@id": orgId(siteUrl) },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "UZS",
        availability: "https://schema.org/InStock",
        url: pageUrl,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      inLanguage: locale.value,
      mainEntity: faqItems.value.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
    breadcrumbList([
      { name: "Evolution Systems", url: `${siteUrl}${homePath === "/" ? "" : homePath}` },
      { name: t("footer.links.tools"), url: `${siteUrl}${localePath("/tools")}` },
      { name: t("tools.audit.breadcrumb"), url: pageUrl },
    ]),
  ]);
});

useHead(() => ({
  script: [{ key: "audit-schema", type: "application/ld+json", innerHTML: pageJsonLd.value }],
}));
</script>

<template>
  <main class="audit page--dark">
    <section class="hero">
      <div class="hero__copy">
        <nav class="crumbs" :aria-label="$t('tools.audit.breadcrumb')">
          <NuxtLink :to="localePath('/tools')">{{ $t("footer.links.tools") }}</NuxtLink>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{{ $t("tools.audit.breadcrumb") }}</span>
        </nav>
        <p class="hero__eyebrow">{{ $t("tools.audit.eyebrow") }}</p>
        <h1 class="hero__title">{{ $t("tools.audit.title") }}</h1>
        <p class="hero__intro">{{ $t("tools.audit.intro") }}</p>
        <div ref="formEl">
          <AuditForm v-model="input" :busy="running" :error="audit.error.value" @submit="start" />
        </div>
        <ul class="hero__trust">
          <li v-for="point in $tm('tools.audit.trust')" :key="$rt(point)">{{ $rt(point) }}</li>
        </ul>
      </div>

      <figure class="showcase">
        <div class="device">
          <div class="device__lid">
            <span class="device__camera" aria-hidden="true" />
            <div class="device__screen">
              <img
                v-if="visitor"
                class="device__shot device__shot--visitor"
                :src="visitor.shot"
                width="1350"
                height="940"
                :alt="$t('tools.audit.report.desktopAlt', { host: visitor.host })"
              >
              <img
                v-else
                class="device__shot"
                :src="`/images/tools/audit-screen-${sampleLocale}-1280.webp`"
                :srcset="`/images/tools/audit-screen-${sampleLocale}-720.webp 720w, /images/tools/audit-screen-${sampleLocale}-1280.webp 1280w`"
                sizes="(max-width: 960px) 92vw, 600px"
                width="1280"
                height="800"
                loading="lazy"
                decoding="async"
                fetchpriority="low"
                :alt="$t('tools.audit.sample.alt')"
              >
              <span class="device__beam" aria-hidden="true" />
              <span
                v-for="(pin, index) in visitor ? [] : samplePins"
                :key="pin.key"
                class="pin"
                :class="[`pin--${pin.status}`, { 'pin--box': pin.box }]"
                :style="{ ...pin.style, '--pin-delay': `${0.35 + index * 0.35}s` }"
                aria-hidden="true"
              >
                <span class="pin__tag">{{ pin.label }}</span>
              </span>
            </div>
          </div>
          <div class="device__base" aria-hidden="true" />
        </div>

        <div class="sample" aria-hidden="true">
          <div class="sample__head">
            <span
              class="sample__ring"
              :class="showcaseBand && `sample__ring--${showcaseBand}`"
              :style="{ '--ring': `${showcaseScore ?? 0}%` }"
            ><span>{{ showcaseScore ?? "…" }}</span></span>
            <span class="sample__lines">
              <span class="sample__host">{{ visitor ? visitor.host : "esys.pro" }}</span>
              <span v-if="showcaseBand" class="sample__band" :class="`sample__band--${showcaseBand}`">
                {{ $t(`tools.audit.report.bands.${showcaseBand}`) }}
              </span>
            </span>
          </div>
          <ul class="sample__rows">
            <li v-for="row in showcaseRows" :key="row.id" :class="`sample__row--${row.status}`">
              <span class="sample__mark" />
              <span class="sample__name">{{ $t(`tools.audit.sample.short.${row.id}`) }}</span>
              <span class="sample__status">
                {{ row.status === "pending" ? $t("tools.audit.report.partPending") : $t(`tools.audit.status.${row.status}`) }}
              </span>
            </li>
          </ul>
        </div>

        <figcaption class="showcase__caption">
          {{ visitor ? $t("tools.audit.sample.visitorCaption", { host: visitor.host }) : $t("tools.audit.sample.caption") }}
        </figcaption>
      </figure>
    </section>

    <div ref="resultsEl" class="results" :class="{ 'results--active': audit.phase.value !== 'idle' && audit.phase.value !== 'error' }">
      <AuditProgress
        v-if="running"
        :host="progressHost"
        :speed-done="audit.speedPhase.value === 'done'"
      />
      <AuditReport
        v-else-if="audit.page.value"
        :page="audit.page.value"
        :speed="audit.speed.value"
        :desktop-shot="audit.desktopShot.value"
        :shot-pending="audit.shotPending.value"
        :speed-phase="audit.speedPhase.value"
        :speed-error="audit.speedError.value"
        :checks="audit.checks.value"
        :parts="audit.parts.value"
        :score="audit.score.value"
        :counts="audit.counts.value"
        @again="again"
      />
    </div>

    <div class="info">
      <section class="info__section" aria-labelledby="audit-groups-title">
        <h2 id="audit-groups-title" class="info__title">{{ $t("tools.audit.groupsInfo.title") }}</h2>
        <p class="info__lead">{{ $t("tools.audit.groupsInfo.text") }}</p>
        <div class="checkmap" aria-hidden="true">
          <span
            v-for="(group, index) in GROUP_ORDER"
            :key="group"
            class="checkmap__seg"
            :class="[`checkmap__seg--${index % 2 ? 'b' : 'a'}`, { 'checkmap__seg--dim': activeGroup && activeGroup !== group }]"
            :style="{ flexGrow: GROUP_CHECK_COUNTS[group] }"
          >
            <span v-for="n in GROUP_CHECK_COUNTS[group]" :key="n" class="checkmap__cell" />
          </span>
        </div>
        <ul class="groups">
          <li
            v-for="(group, index) in GROUP_ORDER"
            :key="group"
            class="groups__item"
            :class="`groups__item--${index % 2 ? 'b' : 'a'}`"
            @mouseenter="activeGroup = group"
            @mouseleave="activeGroup = null"
          >
            <h3 class="groups__name">
              {{ $t(`tools.audit.groups.${group}`) }}
              <span class="groups__count">{{ GROUP_CHECK_COUNTS[group] }}</span>
            </h3>
            <p class="groups__text">{{ $t(`tools.audit.groupsInfo.items.${group}`) }}</p>
          </li>
        </ul>
      </section>

      <section class="info__section" aria-labelledby="audit-scoring-title">
        <h2 id="audit-scoring-title" class="info__title">{{ $t("tools.audit.scoring.title") }}</h2>
        <dl class="scoring">
          <div v-for="item in scoringItems" :key="item.title" class="scoring__item">
            <dt>{{ item.title }}</dt>
            <dd>{{ item.text }}</dd>
          </div>
        </dl>
      </section>

      <section class="info__section" aria-labelledby="audit-compare-title">
        <h2 id="audit-compare-title" class="info__title">{{ $t("tools.audit.compare.title") }}</h2>
        <div class="compare">
          <article v-for="plan in ['express', 'expert']" :key="plan" class="compare__card" :class="`compare__card--${plan}`">
            <h3 class="compare__name">{{ $t(`tools.audit.compare.${plan}.title`) }}</h3>
            <ul class="compare__points">
              <li v-for="point in $tm(`tools.audit.compare.${plan}.points`)" :key="$rt(point)">{{ $rt(point) }}</li>
            </ul>
            <p class="compare__price">{{ $t(`tools.audit.compare.${plan}.price`) }}</p>
            <button type="button" class="compare__cta" @click="plan === 'express' ? scrollToForm() : scrollToLead()">
              {{ $t(`tools.audit.compare.${plan}.cta`) }}
            </button>
          </article>
        </div>
        <div class="services">
          <p class="services__title">{{ $t("tools.audit.services.title") }}</p>
          <NuxtLink
            v-for="service in SERVICE_LINKS"
            :key="service"
            :to="localePath(`/services/${service}`)"
            class="services__link"
          >
            <span class="services__name">{{ $t(`tools.audit.services.${service}`) }}</span>
            <span class="services__text">{{ $t(`tools.audit.services.${service}Text`) }}</span>
          </NuxtLink>
        </div>
      </section>

      <section class="info__section" aria-labelledby="audit-faq-title">
        <h2 id="audit-faq-title" class="info__title">{{ $t("tools.audit.faq.title") }}</h2>
        <div class="faq">
          <details v-for="item in faqItems" :key="item.q" class="faq__item">
            <summary>{{ item.q }}</summary>
            <p>{{ item.a }}</p>
          </details>
        </div>
        <p class="info__updated">
          <time :datetime="tool.updatedAt">{{ $t("tools.audit.updated", { date: updatedLabel }) }}</time>
        </p>
      </section>
    </div>
  </main>
</template>

<style scoped src="./express-audit.css"></style>

<style>
/* Report → PDF: light paper, report only. Unscoped so it reaches the
   components and the global chrome (navbar, footer, widgets). */
@media print {
  body:has(.audit) > *:not(#__nuxt),
  body:has(.audit) header:not(.report__head),
  body:has(.audit) footer,
  body:has(.audit) nav,
  .audit .hero,
  .audit .info,
  .audit .showcase {
    display: none !important;
  }

  html:has(.audit),
  body:has(.audit),
  .audit,
  .audit * {
    background: #ffffff !important;
    color: #111111 !important;
    box-shadow: none !important;
  }

  .audit .results {
    padding: 0 !important;
  }
}
</style>
