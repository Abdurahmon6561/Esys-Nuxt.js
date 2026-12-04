<script setup>
const { portfolioApi } = useApiService();
const { locale, t } = useI18n();
const route = useRoute();
const localePath = useLocalePath();
const { open: openContact } = useContactModal();

const alias = computed(() => route.params.alias);

// Reject scanner probes (Inertia.js, *.php, .env) before hitting the backend
// API. CMS aliases are slugs — no dots/extensions. Cuts log spam and saves a
// backend round-trip per probe.
if (alias.value.includes(".")) {
  throw createError({ statusCode: 404, message: "Not found", fatal: true });
}

// view response envelope: { portfolio, similar }
const { data, pending, error } = await useAsyncData(
  () => `portfolio-${alias.value}`,
  () => portfolioApi.getPortfolioByAlias(alias.value),
  { watch: [locale, alias] }
);

// Missing case must return a real 404 status, not a 200 with error text
if (error.value?.statusCode === 404 || (!error.value && !data.value?.portfolio)) {
  throw createError({ statusCode: 404, message: "Portfolio case not found", fatal: true });
}

const portfolio = computed(() => data.value?.portfolio ?? null);
const similar = computed(() => data.value?.similar ?? []);

// Additive API field: locale-aware {title, alias} pairs. Rendered as links
// (portfolio → service internal linking); the plain title text below stays
// the fallback for cached responses without service_links.
const serviceLinks = computed(() =>
  (portfolio.value?.service_links ?? [])
    .filter((s) => s?.title && s?.alias)
    .map((s) => ({ label: s.title, to: localePath(`/services/${s.alias}`) }))
);
const servicesText = computed(() =>
  (serviceLinks.value.length
    ? serviceLinks.value.map((l) => l.label)
    : portfolio.value?.services ?? []
  ).join(" · ")
);
const techText = computed(() => portfolio.value?.technologies?.join(" · ") || "");
const summary = computed(() => plainText(portfolio.value?.short_text));

const meta = computed(() => {
  const m = [];
  if (servicesText.value) {
    m.push({ label: t("portfolioDetail.services"), value: servicesText.value, links: serviceLinks.value });
  }
  if (portfolio.value?.client) m.push({ label: t("portfolioDetail.client"), value: portfolio.value.client });
  if (techText.value) m.push({ label: t("portfolioDetail.technologies"), value: techText.value });
  return m;
});

const lightboxIndex = ref(-1);
const lightboxImages = computed(() =>
  portfolio.value?.images?.map((img) => ({ src: img.image, alt: portfolio.value.title })) ?? []
);
const isLightboxOpen = computed(() => lightboxIndex.value >= 0);
const openLightbox = (index) => {
  lightboxIndex.value = index;
};
const closeLightbox = () => {
  lightboxIndex.value = -1;
};

// Resolve lightbox labels in the parent so nested i18n keys survive bundling
// and runtime resolution inside the Teleport client component.
const lightboxLabels = computed(() => ({
  close: t("portfolioDetail.lightbox.close"),
  previous: t("portfolioDetail.lightbox.previous"),
  next: t("portfolioDetail.lightbox.next"),
  counter: (current, total) => t("portfolioDetail.lightbox.counter", { current, total }),
}));

// CreativeWork + BreadcrumbList structured data for search engines
const config = useRuntimeConfig();
const siteUrl = config.public.siteUrl || "https://esys.pro";
const apiOrigin = config.public.apiUrl ? new URL(config.public.apiUrl).origin : "";

// Backend may return a relative storage path - social crawlers need an absolute URL.
const absoluteOgImage = (image) => publicMediaUrl(image, { apiOrigin, siteUrl });

// `seo.resolved` comes from the backend resolver (same values the MCP tools
// report). It carries the complete title, so the global titleTemplate is
// bypassed; a locale without its own translation resolves to noindex.
const resolved = computed(() => data.value?.seo?.resolved ?? null);
const defaultOgImage = `${siteUrl}/og-image.png`;
const ogImageCandidate = computed(
  () => absoluteOgImage(resolved.value?.og_image) || absoluteOgImage(portfolio.value?.image)
);
const ogImage = computed(() =>
  resolveOgImage(ogImageCandidate.value, defaultOgImage)
);

useSeoMeta({
  title: () => resolved.value?.title || portfolio.value?.title || t("portfolio.title"),
  titleTemplate: () => (resolved.value?.title ? "%s" : undefined),
  description: () =>
    resolved.value?.description || portfolio.value?.short_text || t("portfolio.subtitle"),
  ogTitle: () => resolved.value?.og_title || undefined,
  ogDescription: () => resolved.value?.og_description || undefined,
  ogImage: () => ogImage.value,
  ogImageAlt: () =>
    isSvgImage(ogImageCandidate.value)
      ? undefined
      : resolved.value?.og_image_alt || undefined,
  twitterImage: () => ogImage.value,
  robots: () => resolved.value?.robots || undefined,
});

usePageAlternates(() =>
  data.value?.seo?.alternates
    ? Object.fromEntries(
        Object.entries(data.value.seo.alternates).map(([loc, a]) => [
          loc,
          loc === "ru" ? `/portfolio/${a}` : `/${loc}/portfolio/${a}`,
        ])
      )
    : null
);

const portfolioJsonLd = computed(() => {
  if (!portfolio.value) return "";
  return JSON.stringify([
    {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      "@id": `${siteUrl}${route.path}#work`,
      name: portfolio.value.title,
      description: summary.value || undefined,
      url: `${siteUrl}${route.path}`,
      image: schemaImage(
        ogImage.value,
        defaultOgImage
      ),
      creator: { "@id": orgId(siteUrl) },
      inLanguage: locale.value,
      ...(portfolio.value.client
        ? {
            about: {
              "@type": "Organization",
              name: portfolio.value.client,
            },
          }
        : {}),
      keywords: portfolio.value.technologies?.length
        ? portfolio.value.technologies.join(", ")
        : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Evolution Systems", item: siteUrl },
        { "@type": "ListItem", position: 2, name: t("nav.portfolio"), item: `${siteUrl}${localePath("/portfolio")}` },
        { "@type": "ListItem", position: 3, name: portfolio.value.title, item: `${siteUrl}${route.path}` },
      ],
    },
  ]);
});

useHead(() => ({
  link: resolved.value?.canonical
    ? [{ rel: "canonical", key: "i18n-canonical", href: resolved.value.canonical }]
    : [],
  script: portfolioJsonLd.value
    ? [
        {
          key: "portfolio-schema",
          type: "application/ld+json",
          innerHTML: portfolioJsonLd.value,
        },
      ]
    : [],
}));
</script>

<template>
  <main class="case page--dark">
    <p v-if="error && !pending" class="case__error">{{ $t("portfolio.error") }}</p>

    <template v-else-if="portfolio">
      <UiPageHeader
        :eyebrow="$t('portfolio.eyebrow')"
        :title="resolved?.h1 || portfolio.title"
        :meta="meta"
      >
        <template #aside>
          <UiArrowLink
            to="/portfolio"
            :text="$t('portfolioDetail.back')"
            direction="back"
          />
        </template>
      </UiPageHeader>

      <div class="case__inner">
        <!-- LCP image: no UiReveal - its post-hydration fade-in delays LCP. -->
        <figure class="case__media">
          <NuxtImg
            :src="portfolio.image"
            :alt="portfolio.title"
            format="webp"
            sizes="sm:100vw lg:1200px"
            fetchpriority="high"
            class="case__hero-img"
          />
        </figure>

        <UiReveal tag="div" class="case__body">
          <p v-if="portfolio.short_text" class="case__lead">
            {{ portfolio.short_text }}
          </p>

          <div class="case__text" v-cms-html="portfolio.text" />

          <div class="case__actions">
            <a
              v-if="portfolio.link"
              :href="portfolio.link"
              class="case__visit"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ $t("portfolioDetail.visitSite") }}
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path
                  d="M5 12h14M13 6l6 6-6 6"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </a>
          </div>
        </UiReveal>

        <!-- Gallery -->
        <section v-if="portfolio.images?.length" class="case__gallery">
          <h2 class="case__section-title">
            {{ $t("portfolioDetail.gallery") }}
          </h2>
          <UiReveal tag="div" class="gallery__grid">
            <button
              v-for="(img, index) in portfolio.images"
              :key="img.id"
              type="button"
              class="gallery__item gallery__trigger"
              :aria-label="lightboxLabels.counter(index + 1, portfolio.images.length)"
              @click="openLightbox(index)"
            >
              <figure class="gallery__figure">
                <NuxtImg
                  :src="img.image"
                  :alt="portfolio.title"
                  loading="lazy"
                  format="webp"
                  sizes="sm:100vw md:50vw"
                />
              </figure>
            </button>
          </UiReveal>
        </section>

        <!-- Lightbox -->
        <UiLightbox
          v-if="isLightboxOpen"
          :images="lightboxImages"
          :initial-index="lightboxIndex"
          :labels="lightboxLabels"
          @close="closeLightbox"
        />

        <!-- Contact CTA -->
        <section class="case__contact">
          <p class="case__contact-text">{{ $t("footer.prompt") }}</p>
          <button type="button" class="case__contact-cta" @click="openContact">
            {{ $t("hero.cta_contact") }}
          </button>
        </section>

        <!-- Similar projects -->
        <section v-if="similar.length" class="case__similar">
          <h2 class="case__section-title">
            {{ $t("portfolioDetail.similar") }}
          </h2>
          <UiReveal tag="div" class="similar__grid">
            <UiCard
              v-for="item in similar"
              :key="item.alias"
              :item="item"
              :to="`/portfolio/${item.alias}`"
              show-text
            />
          </UiReveal>
        </section>
      </div>
    </template>
  </main>
</template>

<style scoped>
.page--dark {
  background: #05051a;
  color: #eef1f7;
  min-height: 100vh;
}

.case__inner {
  max-width: 1000px;
  margin: 0 auto;
  padding: 0 1.5rem 6rem;
}

.case__error {
  max-width: 820px;
  margin: 0 auto;
  padding: 12rem 1.5rem 6rem;
  text-align: center;
  color: #ffb4b4;
}

.case__media {
  margin: 0 0 3rem;
}

.case__hero-img {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 1.25rem;
  background: #0a0a2e;
}

.case__body {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.case__lead {
  margin: 0;
  font-size: clamp(1.125rem, 2vw, 1.375rem);
  line-height: 1.55;
  font-weight: 500;
  color: #eef1f7;
}

.case__text {
  font-size: 1.0625rem;
  line-height: 1.75;
  color: #c3cad8;
}

.case__text :deep(h2),
.case__text :deep(h3) {
  margin: 2rem 0 1rem;
  color: #eef1f7;
  font-weight: 600;
}

.case__text :deep(p) {
  margin: 0 0 1.25rem;
}

.case__text :deep(ul),
.case__text :deep(ol) {
  margin: 0 0 1.25rem;
  padding-left: 1.5rem;
}

.case__text :deep(li) {
  margin: 0.5rem 0;
}

.case__text :deep(a) {
  color: #46e6e1;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.case__text :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 0.75rem;
  margin: 1.5rem 0;
}

.case__actions {
  display: flex;
}

.case__visit {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.85rem 1.75rem;
  font-family: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #0a0a2e;
  background: #fff;
  border-radius: 999px;
  text-decoration: none;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);
  transition: transform 0.2s ease, gap 0.2s ease, box-shadow 0.2s ease;
}

.case__visit:hover {
  transform: translateY(-2px);
  gap: 0.75rem;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.28);
}

.case__gallery,
.case__similar {
  margin-top: 4rem;
  border-top: 1px solid rgba(169, 214, 229, 0.14);
  padding-top: 3rem;
}

.case__section-title {
  margin: 0 0 2.5rem;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #eef1f7;
}

.gallery__grid,
.similar__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 2rem;
}

.gallery__item {
  margin: 0;
}

.gallery__trigger {
  display: block;
  width: 100%;
  padding: 0;
  border: none;
  background: transparent;
  cursor: zoom-in;
  text-align: left;
}

.gallery__figure {
  margin: 0;
}

.gallery__figure img {
  width: 100%;
  border-radius: 1rem;
  background: #0a0a2e;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.gallery__trigger:hover .gallery__figure img,
.gallery__trigger:focus-visible .gallery__figure img {
  transform: scale(1.02);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.3);
}

.gallery__trigger:focus-visible {
  outline: 2px solid #46e6e1;
  outline-offset: 4px;
  border-radius: 1rem;
}

/* Contact CTA block */
.case__contact {
  margin-top: 4rem;
  padding: 3rem 2rem;
  text-align: center;
  border-radius: 1.5rem;
  background: rgba(238, 241, 247, 0.04);
  border: 1px solid rgba(238, 241, 247, 0.08);
}

.case__contact-text {
  margin: 0 0 1.5rem;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #eef1f7;
}

.case__contact-cta {
  padding: 0.85rem 1.75rem;
  font-family: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  color: #0a0a2e;
  background: #fff;
  border: none;
  border-radius: 999px;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);
  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.case__contact-cta:hover {
  transform: translateY(-2px);
  background: #f0f3f7;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.28);
}

@media (max-width: 640px) {
  .case__inner {
    padding-bottom: 4rem;
  }
}
</style>