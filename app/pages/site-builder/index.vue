<script setup>
// ESYS Sites landing. The builder is open by invitation only, so the page
// collects early-access requests. When registration opens, point the buttons
// at the cabinet and revise the copy under `siteBuilder` in the locales.
const EXAMPLES = ["dentist", "bakery", "gym", "garage"];

const { t, tm, rt, locale } = useI18n();
const localePath = useLocalePath();
const siteUrl = useRuntimeConfig().public.siteUrl || "https://esys.pro";

const steps = computed(() =>
  tm("siteBuilder.steps.items").map((item) => ({ title: rt(item.title), text: rt(item.text) })),
);
const freePoints = computed(() => tm("siteBuilder.plans.free.points").map((point) => rt(point)));
const faqItems = computed(() =>
  tm("siteBuilder.faq.items").map((item) => ({ question: rt(item.question), answer: rt(item.answer) })),
);

useSeoMeta({
  title: () => t("siteBuilder.seo.title"),
  description: () => t("siteBuilder.seo.description"),
  ogTitle: () => t("siteBuilder.seo.title"),
  ogDescription: () => t("siteBuilder.seo.description"),
});

const pageJsonLd = computed(() => {
  const pageUrl = `${siteUrl}${localePath("/site-builder")}`;
  const homePath = localePath("/");
  return JSON.stringify([
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: t("siteBuilder.seo.title"),
      description: t("siteBuilder.seo.description"),
      url: pageUrl,
      inLanguage: locale.value,
      isPartOf: { "@id": websiteId(siteUrl) },
      publisher: { "@id": orgId(siteUrl) },
    },
    breadcrumbList([
      { name: "Evolution Systems", url: `${siteUrl}${homePath === "/" ? "" : homePath}` },
      { name: "ESYS Sites", url: pageUrl },
    ]),
  ]);
});

useHead(() => ({
  script: [{ key: "site-builder-schema", type: "application/ld+json", innerHTML: pageJsonLd.value }],
}));
</script>

<template>
  <main class="sb">
    <section class="sb__inner sb-hero">
      <div>
        <p class="sb-hero__name">ESYS Sites</p>
        <h1 class="sb-hero__title">{{ $t("siteBuilder.hero.title") }}</h1>
        <p class="sb-hero__text">{{ $t("siteBuilder.hero.text") }}</p>
        <a href="#early-access" class="sb-btn">{{ $t("siteBuilder.hero.cta") }}</a>
        <p class="sb-hero__note">{{ $t("siteBuilder.hero.note") }}</p>
      </div>
      <div class="sb-hero__art">
        <HomeProductArt kind="sites" />
      </div>
    </section>

    <section class="sb__inner sb-section">
      <h2 class="sb__title">{{ $t("siteBuilder.examples.title") }}</h2>
      <p class="sb__lead">{{ $t("siteBuilder.examples.text") }}</p>
      <ul class="sb-examples" tabindex="0" :aria-label="$t('siteBuilder.examples.title')">
        <li v-for="id in EXAMPLES" :key="id" class="sb-examples__item">
          <img
            :src="`/images/site-builder/${id}.webp`"
            :alt="$t(`siteBuilder.examples.items.${id}.alt`)"
            width="720"
            height="1520"
            loading="lazy"
            decoding="async"
            class="sb-examples__shot"
          >
          <p class="sb-examples__name">{{ $t(`siteBuilder.examples.items.${id}.name`) }}</p>
        </li>
      </ul>
    </section>

    <section class="sb__inner sb-section">
      <h2 class="sb__title">{{ $t("siteBuilder.steps.title") }}</h2>
      <ol class="sb-steps">
        <li v-for="step in steps" :key="step.title" class="sb-steps__item">
          <h3 class="sb-steps__title">{{ step.title }}</h3>
          <p class="sb-steps__text">{{ step.text }}</p>
        </li>
      </ol>
    </section>

    <section class="sb__inner sb-section">
      <h2 class="sb__title">{{ $t("siteBuilder.plans.title") }}</h2>
      <div class="sb-plans">
        <div class="sb-plans__free">
          <h3 class="sb-plans__name">{{ $t("siteBuilder.plans.free.name") }}</h3>
          <p class="sb-plans__text">{{ $t("siteBuilder.plans.free.text") }}</p>
          <ul class="sb-plans__points">
            <li v-for="point in freePoints" :key="point">{{ point }}</li>
          </ul>
        </div>
        <div class="sb-plans__company">
          <h3 class="sb-plans__name">{{ $t("siteBuilder.plans.company.name") }}</h3>
          <p class="sb-plans__text">{{ $t("siteBuilder.plans.company.text") }}</p>
          <p class="sb-plans__text">
            {{ $t("siteBuilder.plans.studio.text") }}
            <NuxtLink :to="localePath('/services')" class="sb-link">{{ $t("siteBuilder.plans.studio.link") }}</NuxtLink>
          </p>
        </div>
      </div>
    </section>

    <Faq :items="faqItems" :title="$t('siteBuilder.faq.title')" :subtitle="$t('siteBuilder.faq.subtitle')" />

    <section id="early-access" class="sb__inner sb-access">
      <div>
        <h2 class="sb__title">{{ $t("siteBuilder.access.title") }}</h2>
        <p class="sb__lead">{{ $t("siteBuilder.access.text") }}</p>
      </div>
      <ContactForm
        compact
        subject="ESYS Sites"
        :message-label="$t('siteBuilder.access.business')"
        :message-placeholder="$t('siteBuilder.access.businessPlaceholder')"
        :submit-label="$t('siteBuilder.access.submit')"
        :success-text="$t('siteBuilder.access.success')"
      />
    </section>
  </main>
</template>

<style scoped>
.sb {
  background: var(--c-ground-paint);
  color: var(--c-ink);
}

.sb__inner {
  max-width: 1200px;
  margin: 0 auto;
  padding-inline: 1.5rem;
}

.sb-section {
  padding-block: 5rem;
}

.sb__title {
  margin: 0;
  max-width: 24ch;
  font-size: clamp(1.75rem, 1.2rem + 2.2vw, 2.75rem);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.02em;
  color: var(--c-strong);
  text-wrap: balance;
}

.sb__lead {
  max-width: 60ch;
  margin: 1rem 0 0;
  font-size: 1.0625rem;
  line-height: 1.6;
  color: var(--c-ink-2);
  text-wrap: pretty;
}

.sb-link {
  color: var(--c-accent);
  text-underline-offset: 0.2em;
}

.sb-btn {
  display: inline-flex;
  align-items: center;
  min-height: 3.25rem;
  padding: 0.75rem 1.75rem;
  border-radius: 999px;
  background: var(--c-fill);
  color: var(--c-on-fill);
  font-weight: 600;
  text-decoration: none;
  transition: background 0.2s ease;
}

.sb-btn:hover {
  background: var(--c-fill-hover);
}

.sb-btn:focus-visible,
.sb-link:focus-visible,
.sb-examples:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 4px;
}

/* Hero */
.sb-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
  gap: 3rem;
  align-items: center;
  padding-block: 9rem 4rem;
}

.sb-hero__name {
  margin: 0 0 1rem;
  font-weight: 600;
  color: var(--c-sky);
}

.sb-hero__title {
  margin: 0;
  font-size: clamp(2.25rem, 1.3rem + 3.6vw, 4rem);
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.03em;
  color: var(--c-strong);
  text-wrap: balance;
}

.sb-hero__text {
  max-width: 48ch;
  margin: 1.5rem 0 2rem;
  font-size: 1.125rem;
  line-height: 1.6;
  color: var(--c-ink-1);
  text-wrap: pretty;
}

.sb-hero__note {
  margin: 1rem 0 0;
  max-width: 44ch;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--c-ink-2);
}

.sb-hero__art {
  min-width: 0;
}

/* Examples: the four generated sites carry the colour of the page */
.sb-examples {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.5rem;
  margin: 3rem 0 0;
  padding: 0;
  list-style: none;
}

.sb-examples__shot {
  display: block;
  width: 100%;
  height: auto;
  border: 6px solid var(--c-line-strong);
  border-radius: 2rem;
}

.sb-examples__name {
  margin: 1rem 0 0;
  text-align: center;
  color: var(--c-ink-1);
}

/* Steps */
.sb-steps {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 2rem;
  margin: 3rem 0 0;
  padding: 0;
  list-style: none;
  counter-reset: step;
}

.sb-steps__item {
  counter-increment: step;
  padding-top: 1.25rem;
  border-top: 2px solid rgba(var(--c-accent-rgb), 0.5);
}

.sb-steps__title {
  margin: 0;
  font-size: 1.1875rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--c-strong);
}

.sb-steps__title::before {
  content: counter(step) ". ";
  color: var(--c-accent);
}

.sb-steps__text {
  margin: 0.75rem 0 0;
  line-height: 1.6;
  color: var(--c-ink-2);
  text-wrap: pretty;
}

/* Plans */
.sb-plans {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 3rem;
  margin-top: 3rem;
}

.sb-plans__free {
  padding: 2.5rem;
  border-radius: 1.25rem;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
}

.sb-plans__company {
  padding-block: 2.5rem;
}

.sb-plans__name {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--c-strong);
}

.sb-plans__text {
  margin: 0.75rem 0 0;
  max-width: 52ch;
  line-height: 1.6;
  color: var(--c-ink-2);
}

.sb-plans__points {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem 2rem;
  margin: 1.75rem 0 0;
  padding-left: 1.1rem;
  line-height: 1.5;
}

.sb-plans__points li::marker {
  color: var(--c-accent);
}

/* Early access */
.sb-access {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  gap: 3rem;
  padding-block: 5rem 7rem;
  scroll-margin-top: 6rem;
}

@media (max-width: 900px) {
  .sb-hero,
  .sb-plans,
  .sb-access {
    grid-template-columns: minmax(0, 1fr);
  }

  .sb-hero {
    padding-block: 7.5rem 2rem;
  }

  .sb-plans {
    gap: 0;
  }

  .sb-plans__company {
    padding-bottom: 0;
  }

  .sb-steps {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sb-examples {
    grid-template-columns: repeat(4, 15rem);
    gap: 1rem;
    margin-inline: -1.5rem;
    padding: 0 1.5rem 0.5rem;
    overflow-x: auto;
    scroll-snap-type: x proximity;
    scroll-padding-inline: 1.5rem;
  }

  .sb-examples__item {
    scroll-snap-align: start;
  }
}

@media (max-width: 560px) {
  .sb-section {
    padding-block: 3.5rem;
  }

  .sb-steps,
  .sb-plans__points {
    grid-template-columns: minmax(0, 1fr);
  }

  .sb-plans__free {
    padding: 1.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sb-btn {
    transition: none;
  }
}
</style>
