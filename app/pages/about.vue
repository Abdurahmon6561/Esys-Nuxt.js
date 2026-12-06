<script setup>
const { t } = useI18n();
const localePath = useLocalePath();
const route = useRoute();
const config = useRuntimeConfig();
const siteUrl = config.public.siteUrl || "https://esys.pro";

const PROCESS_STEPS = 5;
const VALUE_COUNT = 3;

const steps = Array.from({ length: PROCESS_STEPS }, (_, i) => i + 1);
const values = Array.from({ length: VALUE_COUNT }, (_, i) => i + 1);

useSeoMeta({
  title: () => t("about.seo.title"),
  description: () => t("about.seo.description"),
  ogTitle: () => t("about.seo.title"),
  ogDescription: () => t("about.seo.description"),
});

const aboutJsonLd = computed(() => {
  const homePath = localePath("/");
  const pageUrl = `${siteUrl}${route.path}`;
  return JSON.stringify([
    {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      url: pageUrl,
      name: t("about.title"),
      about: { "@id": orgId(siteUrl) },
      isPartOf: { "@id": websiteId(siteUrl) },
    },
    breadcrumbList([
      {
        name: "Evolution Systems",
        url: `${siteUrl}${homePath === "/" ? "" : homePath}`,
      },
      { name: t("nav.about"), url: pageUrl },
    ]),
  ]);
});

useHead(() => ({
  script: [
    {
      key: "about-schema",
      type: "application/ld+json",
      innerHTML: aboutJsonLd.value,
    },
  ],
}));
</script>

<template>
  <main class="about page--dark">
    <UiPageHeader
      :eyebrow="$t('about.eyebrow')"
      :title="$t('about.title')"
    />

    <div class="about__inner">
      <UiReveal>
        <p class="about__intro">{{ $t("about.intro") }}</p>
      </UiReveal>

      <!-- Process -->
      <section class="about__section">
        <UiSectionHead
          :eyebrow="$t('about.process.eyebrow')"
          :title="$t('about.process.title')"
          :subtitle="$t('about.process.subtitle')"
        />
        <UiReveal tag="ol" class="about__steps">
          <li v-for="n in steps" :key="n" class="step">
            <span class="step__num">{{ String(n).padStart(2, "0") }}</span>
            <div class="step__body">
              <h3 class="step__title">{{ $t(`about.process.s${n}.title`) }}</h3>
              <p class="step__text">{{ $t(`about.process.s${n}.text`) }}</p>
            </div>
          </li>
        </UiReveal>
      </section>

      <!-- Values -->
      <section class="about__section">
        <UiSectionHead
          :eyebrow="$t('about.values.eyebrow')"
          :title="$t('about.values.title')"
        />
        <UiReveal tag="div" class="about__values">
          <article v-for="n in values" :key="n" class="value">
            <h3 class="value__title">{{ $t(`about.values.v${n}.title`) }}</h3>
            <p class="value__text">{{ $t(`about.values.v${n}.text`) }}</p>
          </article>
        </UiReveal>
      </section>
    </div>
  </main>
</template>

<style scoped>
.page--dark {
  background: var(--c-ground-paint);
  color: var(--c-ink);
  min-height: 100vh;
}

.about__inner {
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 1.5rem 6rem;
}

.about__intro {
  margin: 0 0 5rem;
  max-width: 46ch;
  font-size: clamp(1.1rem, 2.2vw, 1.35rem);
  line-height: 1.65;
  color: var(--c-ink-1);
}

.about__section {
  margin-bottom: 5rem;
}

/* ── Process steps ── */
.about__steps {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.step {
  display: flex;
  gap: 2rem;
  padding: 1.75rem 0;
  border-bottom: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
}

.step:first-child {
  border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
}

.step__num {
  flex-shrink: 0;
  width: 3rem;
  font-size: 0.9375rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: rgba(var(--c-sky-rgb), calc(0.55 + 0.45 * var(--c-text-lift)));
  padding-top: 0.2rem;
}

.step__title {
  margin: 0 0 0.5rem;
  font-size: clamp(1.1rem, 2vw, 1.3rem);
  font-weight: 600;
  color: var(--c-strong);
}

.step__text {
  margin: 0;
  max-width: 62ch;
  font-size: 0.9375rem;
  line-height: 1.65;
  color: var(--c-ink-2);
}

/* ── Values ── */
.about__values {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
}

.value {
  padding: 2rem 1.75rem;
  border-radius: 20px;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
}

.value__title {
  margin: 0 0 0.75rem;
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--c-sky);
}

.value__text {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.65;
  color: var(--c-ink-2);
}

@media (max-width: 640px) {
  .about__intro {
    margin-bottom: 3.5rem;
  }
  .about__section {
    margin-bottom: 3.5rem;
  }
  .step {
    gap: 1.25rem;
  }
}
</style>
