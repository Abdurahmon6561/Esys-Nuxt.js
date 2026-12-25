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
// Stack = tech-typed tags only. Responses cached before the tag types existed
// have no `stack`; they fall back to the legacy all-tags list.
const stack = computed(() => portfolio.value?.stack ?? portfolio.value?.technologies ?? []);
const techText = computed(() => stack.value.join(" · "));
const summary = computed(() => plainText(portfolio.value?.short_text));

// Industry entries link to the filtered catalogue (internal linking).
const industryLinks = computed(() =>
  (portfolio.value?.industries ?? [])
    .filter((i) => i?.slug && i?.label)
    .map((i) => ({ label: i.label, to: `${localePath("/portfolio")}?industry=${encodeURIComponent(i.slug)}` }))
);
const scopeText = computed(() => (portfolio.value?.scope ?? []).map((s) => s.label).join(" · "));
const features = computed(() => portfolio.value?.features ?? []);
const results = computed(() => (portfolio.value?.results ?? []).filter((r) => r?.value && r?.label));
const review = computed(() => (portfolio.value?.review?.text ? portfolio.value.review : null));

// Header row: Client · Industry · Year · Timeline · Services · What we did · Stack.
const meta = computed(() => {
  const p = portfolio.value;
  const m = [];
  if (p?.client) m.push({ label: t("portfolioDetail.client"), value: p.client });
  if (industryLinks.value.length) {
    m.push({
      label: t("portfolioDetail.industry"),
      value: industryLinks.value.map((l) => l.label).join(" · "),
      links: industryLinks.value,
    });
  }
  if (p?.year) m.push({ label: t("portfolioDetail.year"), value: String(p.year) });
  if (p?.duration) m.push({ label: t("portfolioDetail.duration"), value: p.duration });
  if (servicesText.value) {
    m.push({ label: t("portfolioDetail.services"), value: servicesText.value, links: serviceLinks.value });
  }
  if (scopeText.value) m.push({ label: t("portfolioDetail.scope"), value: scopeText.value });
  if (techText.value) m.push({ label: t("portfolioDetail.technologies"), value: techText.value });
  return m;
});

// Gallery frame alt: its own, else the case title.
const frameAlt = (img) => img?.alt || portfolio.value?.title || "";

const lightboxIndex = ref(-1);
const lightboxImages = computed(() =>
  portfolio.value?.images?.map((img) => ({ src: img.image, alt: frameAlt(img) })) ?? []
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
      creator: { "@type": "Organization", "@id": orgId(siteUrl), name: "Evolution Systems" },
      inLanguage: locale.value,
      ...(portfolio.value.year ? { dateCreated: String(portfolio.value.year) } : {}),
      ...(portfolio.value.client
        ? {
            about: {
              "@type": "Organization",
              name: portfolio.value.client,
            },
          }
        : {}),
      keywords: stack.value.length ? stack.value.join(", ") : undefined,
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
            :alt="portfolio.image_alt || portfolio.title"
            format="webp"
            sizes="sm:100vw lg:1200px"
            fetchpriority="high"
            class="case__hero-img"
          />
        </figure>

        <!-- Key figures -->
        <section v-if="results.length" class="case__results" :aria-label="$t('portfolioDetail.results')">
          <dl class="results__grid">
            <div v-for="(r, i) in results" :key="i" class="results__item">
              <dt class="results__label">{{ r.label }}</dt>
              <dd class="results__value">{{ r.value }}</dd>
            </div>
          </dl>
        </section>

        <UiReveal tag="div" class="case__body">
          <p v-if="portfolio.short_text" class="case__lead">
            {{ portfolio.short_text }}
          </p>

          <ul v-if="features.length" class="case__features" :aria-label="$t('portfolioDetail.features')">
            <li v-for="f in features" :key="f" class="case__feature">{{ f }}</li>
          </ul>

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

        <!-- Client review: after the text, before the gallery -->
        <figure v-if="review" class="case__review">
          <figcaption class="case__section-title review__title">{{ $t("portfolioDetail.review") }}</figcaption>
          <blockquote class="review__text">{{ review.text }}</blockquote>
          <div class="review__author">
            <NuxtImg
              v-if="review.image"
              :src="review.image"
              alt=""
              width="48"
              height="48"
              format="webp"
              loading="lazy"
              class="review__avatar"
            />
            <div>
              <p class="review__name">{{ review.name }}</p>
              <p v-if="review.company" class="review__company">{{ review.company }}</p>
            </div>
          </div>
        </figure>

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
                  :alt="frameAlt(img)"
                  loading="lazy"
                  format="webp"
                  sizes="sm:100vw md:50vw"
                />
                <figcaption v-if="img.caption" class="gallery__caption">{{ img.caption }}</figcaption>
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
  background: var(--c-ground-paint);
  color: var(--c-ink);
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
  color: var(--c-danger);
}

.case__media {
  margin: 0 0 3rem;
}

.case__hero-img {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: 1.25rem;
  background: var(--c-media);
}

.case__results {
  margin: 0 0 3rem;
}

.results__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 1rem;
  margin: 0;
}

.results__item {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.375rem;
  padding: 1.25rem 1.25rem 1.375rem;
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.1 * var(--c-line-k)));
  border-radius: 1rem;
  background: rgba(var(--lt-raise-rgb, var(--c-fg-rgb)), calc(0.03 + var(--lt-raise-k, 0)));
}

.results__value {
  margin: 0;
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  font-weight: 700;
  line-height: 1.05;
  color: var(--c-accent);
  font-variant-numeric: tabular-nums;
}

.results__label {
  font-size: 0.9375rem;
  line-height: 1.4;
  color: var(--c-ink-1);
}

.case__features {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.case__feature {
  padding: 0.375rem 0.875rem;
  border: 1px solid rgba(var(--c-accent-rgb), calc(0.3 * var(--c-line-k)));
  border-radius: 999px;
  font-size: 0.875rem;
  color: var(--lt-ink, #d9f9f8);
}

.case__review {
  margin: 4rem 0 0;
  padding: 2rem;
  border-left: 3px solid var(--c-accent);
  border-radius: 0 1rem 1rem 0;
  background: rgba(var(--lt-raise-rgb, var(--c-fg-rgb)), calc(0.03 + var(--lt-raise-k, 0)));
}

.review__title {
  display: block;
}

.review__text {
  margin: 0 0 1.5rem;
  font-size: 1.125rem;
  line-height: 1.7;
  color: var(--c-ink);
  white-space: pre-line;
}

.review__author {
  display: flex;
  align-items: center;
  gap: 0.875rem;
}

.review__avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
}

.review__name {
  margin: 0;
  font-weight: 600;
  color: var(--c-ink);
}

.review__company {
  margin: 0.125rem 0 0;
  font-size: 0.875rem;
  color: var(--c-ink-4);
}

.gallery__caption {
  padding: 0.75rem 0.25rem 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--c-ink-4);
  text-align: left;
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
  color: var(--c-ink);
}

.case__text {
  font-size: 1.0625rem;
  line-height: 1.75;
  color: var(--c-ink-1);
}

.case__text :deep(h2),
.case__text :deep(h3) {
  margin: 2rem 0 1rem;
  color: var(--c-ink);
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
  color: var(--c-accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.case__text :deep(figure) {
  margin: 2rem 0;
}

.case__text :deep(figure img) {
  display: block;
  width: 100%;
  margin: 0;
}

/* several images in one figure (phone screens, before/after) share one row, caption below */
.case__text :deep(figure:has(> img + img)) {
  display: flex;
  flex-wrap: wrap;
  gap: clamp(0.5rem, 2vw, 1rem);
  align-items: flex-start;
}

.case__text :deep(figure > img + img),
.case__text :deep(figure > img:has(+ img)) {
  flex: 1 1 0;
  min-width: 0;
}

.case__text :deep(figure:has(> img + img) > figcaption) {
  flex: 0 0 100%;
  margin-top: 0;
}

.case__text :deep(figcaption) {
  margin-top: 0.75rem;
  color: var(--c-ink-4);
  font-size: 0.875rem;
  line-height: 1.5;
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
  color: var(--c-on-fill);
  background: var(--c-fill);
  border-radius: 999px;
  text-decoration: none;
  box-shadow: 0 6px 18px rgba(var(--c-shadow-rgb), calc(0.18 * var(--c-shadow-k)));
  transition: transform 0.2s ease, gap 0.2s ease, box-shadow 0.2s ease;
}

.case__visit:hover {
  transform: translateY(-2px);
  gap: 0.75rem;
  box-shadow: 0 10px 26px rgba(var(--c-shadow-rgb), calc(0.28 * var(--c-shadow-k)));
}

.case__gallery,
.case__similar {
  margin-top: 4rem;
  border-top: 1px solid rgba(var(--c-sky-rgb), calc(0.14 * var(--c-line-k)));
  padding-top: 3rem;
}

.case__section-title {
  margin: 0 0 2.5rem;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--c-ink);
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
  background: var(--c-media);
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.gallery__trigger:hover .gallery__figure img,
.gallery__trigger:focus-visible .gallery__figure img {
  transform: scale(1.02);
  box-shadow: 0 12px 32px rgba(var(--c-shadow-rgb), calc(0.3 * var(--c-shadow-k)));
}

.gallery__trigger:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 4px;
  border-radius: 1rem;
}

/* Contact CTA block */
.case__contact {
  margin-top: 4rem;
  padding: 3rem 2rem;
  text-align: center;
  border-radius: 1.5rem;
  background: rgba(var(--lt-raise-rgb, var(--c-ink-rgb)), calc(0.04 + var(--lt-raise-k, 0)));
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.08 * var(--c-line-k)));
}

.case__contact-text {
  margin: 0 0 1.5rem;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--c-ink);
}

.case__contact-cta {
  padding: 0.85rem 1.75rem;
  font-family: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--c-on-fill);
  background: var(--c-fill);
  border: none;
  border-radius: 999px;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(var(--c-shadow-rgb), calc(0.18 * var(--c-shadow-k)));
  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.case__contact-cta:hover {
  transform: translateY(-2px);
  background: var(--c-fill-hover);
  box-shadow: 0 10px 26px rgba(var(--c-shadow-rgb), calc(0.28 * var(--c-shadow-k)));
}

@media (max-width: 640px) {
  .case__inner {
    padding-bottom: 4rem;
  }
}
</style>