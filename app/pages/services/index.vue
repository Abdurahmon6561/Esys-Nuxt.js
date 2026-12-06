<script setup>
import { pricingCopy } from "~/components/pricing/copy.js";

const { servicesApi } = useApiService();
const { locale, t } = useI18n();
const localePath = useLocalePath();
const route = useRoute();
const { open: openContact } = useContactModal();
const config = useRuntimeConfig();
const siteUrl = config.public.siteUrl || "https://esys.pro";

// getServices() → services. Envelope: { data: [{ title, short_text, text, image }] }.
const { data, pending, error } = await useAsyncData(
  "services-all",
  () => servicesApi.getServices(),
  { watch: [locale] }
);

const items = computed(() => data.value?.data ?? []);
const hasPricing = computed(() => items.value.some((item) => item.pricing));
const cardPrice = (item) =>
  formatServicePrice(item.pricing, pricingCopy[locale.value], { fromOnly: true });

const SKELETON_COUNT = 4;

// `text` is the full HTML body; prefer the short summary, stripped of markup.
const cardText = (item) =>
  plainText(item.short_text) || metaDescription(item.text, 220);

useSeoMeta({
  title: () => t("services.seo.title"),
  description: () => t("services.seo.description"),
  ogTitle: () => t("services.seo.title"),
  ogDescription: () => t("services.seo.description"),
});

const breadcrumbsJsonLd = computed(() => {
  const homePath = localePath("/");
  return JSON.stringify(
    breadcrumbList([
      {
        name: "Evolution Systems",
        url: `${siteUrl}${homePath === "/" ? "" : homePath}`,
      },
      { name: t("nav.services"), url: `${siteUrl}${route.path}` },
    ])
  );
});

const servicesJsonLd = computed(() => JSON.stringify({
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: items.value.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.title,
    url: `${siteUrl}${localePath(`/services/${item.alias}`)}`,
  })),
}));

useHead(() => ({
  script: [
    {
      key: "services-breadcrumb-schema",
      type: "application/ld+json",
      innerHTML: breadcrumbsJsonLd.value,
    },
    {
      key: "services-item-list-schema",
      type: "application/ld+json",
      innerHTML: servicesJsonLd.value.replace(/</g, "\\u003c"),
    },
  ],
}));
</script>

<template>
  <main class="services page--dark">
    <div class="services__inner">
      <UiSectionHead
        level="h1"
        :eyebrow="$t('services.eyebrow')"
        :title="$t('services.title')"
        :subtitle="$t('services.subtitle')"
      />

      <p v-if="error" class="services__error">{{ $t("services.error") }}</p>

      <div v-else-if="pending" class="services__grid">
        <UiSkeleton
          v-for="n in SKELETON_COUNT"
          :key="n"
          min-height="320px"
        />
      </div>

      <UiReveal v-else tag="div" class="services__grid">
        <NuxtLink
          v-for="(item, index) in items"
          :key="item.alias"
          :to="localePath(`/services/${item.alias}`)"
          class="scard"
        >
          <span class="scard__num">{{ String(index + 1).padStart(2, "0") }}</span>
          <div class="scard__icon" aria-hidden="true">
            <img :src="item.image" alt="" loading="lazy" />
          </div>
          <h2 class="scard__title">{{ item.title }}</h2>
          <p class="scard__text">{{ cardText(item) }}</p>
          <p v-if="item.pricing && cardPrice(item)" class="scard__price">{{ cardPrice(item) }}</p>
          <button type="button" class="scard__cta" @click.prevent="openContact">
            {{ $t("services.cta") }}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </button>
        </NuxtLink>
      </UiReveal>

      <section v-if="!error && !pending && hasPricing" class="services__pricing">
        <h2>{{ $t("services.priceSummary.compareTitle") }}</h2>
        <p>{{ $t("services.priceSummary.compareText") }}</p>
        <NuxtLink :to="localePath('/pricing')">
          {{ $t("services.priceSummary.compareLink") }}
        </NuxtLink>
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

.services__inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 9rem 1.5rem 6rem;
}

.services__error {
  text-align: center;
  color: var(--c-danger);
}

.services__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 1.5rem;
}

.services__pricing {
  margin-top: 3rem;
  padding-top: 2.5rem;
  border-top: 1px solid rgba(var(--c-sky-rgb), calc(0.14 * var(--c-line-k)));
}

.services__pricing h2 {
  margin: 0 0 1rem;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
}

.services__pricing p {
  color: var(--c-ink-2);
  line-height: 1.65;
}

.services__pricing a {
  color: var(--c-sky);
  text-underline-offset: 3px;
}

.services__pricing a:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 3px;
}

@media (min-width: 900px) {
  .services__grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

.scard {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 2.25rem 2rem;
  border-radius: 24px;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
  overflow: hidden;
  text-decoration: none;
  color: inherit;
  transition:
    transform 0.35s ease,
    border-color 0.35s ease,
    background 0.35s ease;
}

.scard:hover {
  transform: translateY(-4px);
  border-color: rgba(var(--c-sky-rgb), calc(0.32 * var(--c-line-k)));
  background: rgba(var(--c-card2-rgb), calc(0.55 + var(--c-card-boost)));
}

.scard__num {
  position: absolute;
  top: 1.5rem;
  right: 1.75rem;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  color: rgba(var(--c-sky-rgb), calc(0.45 + 0.55 * var(--c-text-lift)));
}

.scard__icon {
  display: grid;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 16px;
  background: rgba(var(--c-deep-rgb), 0.18);
  border: 1px solid rgba(var(--c-deep-rgb), 0.3);
}

.scard__icon img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
  /* Source SVGs use a near-black fill (#222) - invert to white so they
     are visible on the dark card. */
  filter: brightness(0) invert(1);
}

.scard__title {
  margin: 0;
  font-size: clamp(1.25rem, 2.4vw, 1.5rem);
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--c-strong);
}

.scard__text {
  margin: 0;
  flex: 1;
  font-size: 0.9375rem;
  line-height: 1.65;
  color: var(--c-ink-2);
}

.scard__price {
  margin: 0;
  color: var(--c-accent);
  font-size: 1.125rem;
  font-weight: 600;
}

.scard__cta {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  align-self: flex-start;
  margin-top: 0.5rem;
  padding: 0;
  border: none;
  background: none;
  font-family: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--c-sky);
  cursor: pointer;
  transition: color 0.25s ease, gap 0.25s ease;
}

.scard__cta svg {
  width: 1rem;
  height: 1rem;
  transition: transform 0.25s ease;
}

.scard__cta:hover {
  color: var(--c-strong);
  gap: 0.75rem;
}

.scard__cta:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 3px;
  border-radius: 4px;
}

@media (max-width: 640px) {
  .services__inner {
    padding: 8rem 1.5rem 4rem;
  }
  .scard {
    padding: 1.75rem 1.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .scard,
  .scard__cta,
  .scard__cta svg {
    transition: none;
  }
  .scard:hover {
    transform: none;
  }
}

/* Light theme: source SVGs are near-black already, no inversion */
html[data-theme="light"] .scard__icon img {
  filter: none;
  opacity: 0.85;
}
</style>
