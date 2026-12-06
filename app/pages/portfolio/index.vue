<script setup>
const { portfolioApi } = useApiService();
const { locale, t } = useI18n();
const localePath = useLocalePath();
const route = useRoute();
const config = useRuntimeConfig();
const siteUrl = config.public.siteUrl || "https://esys.pro";

// getPortfolios() → portfolio/all. Envelope: { data: [...] }.
const { data, pending, error } = await useAsyncData(
  "portfolios-all",
  () => portfolioApi.getPortfolios(),
  { watch: [locale] }
);

const allItems = computed(() => data.value?.data ?? []);

// Industry filter: ?industry=<slug>, applied client-side (no refetch, no
// reload). Chips are real links, so every filtered view is crawlable.
const industries = computed(() => {
  const map = new Map();
  for (const item of allItems.value) {
    for (const ind of item.industries ?? []) {
      if (!ind?.slug || !ind?.label) continue;
      const entry = map.get(ind.slug) ?? { slug: ind.slug, label: ind.label, count: 0 };
      entry.count += 1;
      map.set(ind.slug, entry);
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
});
const activeIndustry = computed(() => {
  const slug = typeof route.query.industry === "string" ? route.query.industry : "";
  return industries.value.find((i) => i.slug === slug) ?? null;
});
// A filtered view is its own indexable page only with 2+ cases; thinner ones
// stay reachable but noindex, canonical to the full catalogue.
const MIN_INDEXABLE = 2;
const filterIndexable = computed(() => (activeIndustry.value?.count ?? 0) >= MIN_INDEXABLE);

// The admin `order` (as returned by the API) is the catalogue order; a filter only narrows it.
const items = computed(() => {
  const slug = activeIndustry.value?.slug;
  if (!slug) return allItems.value;
  return allItems.value.filter((item) => item.industries?.some((i) => i.slug === slug));
});

const industryLink = (slug) => (slug ? { path: route.path, query: { industry: slug } } : { path: route.path });

const pageTitle = computed(() =>
  activeIndustry.value
    ? `${t("portfolio.filtered", { industry: activeIndustry.value.label })} | ${t("portfolio.title")}`
    : t("portfolio.seo.title")
);
const pageDescription = computed(() =>
  activeIndustry.value
    ? t("portfolio.filteredDescription", { industry: activeIndustry.value.label })
    : t("portfolio.seo.description")
);

useSeoMeta({
  title: () => pageTitle.value,
  description: () => pageDescription.value,
  ogTitle: () => pageTitle.value,
  ogDescription: () => pageDescription.value,
  robots: () => (activeIndustry.value && !filterIndexable.value ? "noindex, follow" : undefined),
});

const breadcrumbsJsonLd = computed(() => {
  const homePath = localePath("/");
  return JSON.stringify(
    breadcrumbList([
      {
        name: "Evolution Systems",
        url: `${siteUrl}${homePath === "/" ? "" : homePath}`,
      },
      { name: t("nav.portfolio"), url: `${siteUrl}${route.path}` },
    ])
  );
});

// ItemList enumerating every case URL for crawlers.
const itemListJsonLd = computed(() => {
  const entries = items.value.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    url: `${siteUrl}${localePath(`/portfolio/${item.alias}`)}`,
    name: item.title,
  }));
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    numberOfItems: entries.length,
    itemListElement: entries,
  });
});

const canonicalHref = computed(() =>
  activeIndustry.value && filterIndexable.value
    ? `${siteUrl}${route.path}?industry=${encodeURIComponent(activeIndustry.value.slug)}`
    : `${siteUrl}${route.path}`
);

useHead(() => ({
  link: [{ rel: "canonical", key: "i18n-canonical", href: canonicalHref.value }],
  script: [
    {
      key: "portfolio-breadcrumb-schema",
      type: "application/ld+json",
      innerHTML: breadcrumbsJsonLd.value,
    },
    {
      key: "portfolio-itemlist-schema",
      type: "application/ld+json",
      innerHTML: itemListJsonLd.value,
    },
  ],
}));
</script>

<template>
  <UiPageList
    :eyebrow="$t('portfolio.eyebrow')"
    :title="$t('portfolio.title')"
    :subtitle="$t('portfolio.subtitle')"
    :error-text="$t('portfolio.error')"
    :items="items"
    :pending="pending"
    :error="!!error"
  >
    <template #intro>
      <p>{{ $t("portfolio.intro.p1") }}</p>
      <i18n-t
        keypath="portfolio.intro.p2"
        tag="p"
        scope="global"
      >
        <template #websites>
          <NuxtLink :to="localePath('/services/websites')">
            {{ $t("portfolio.intro.websites") }}
          </NuxtLink>
        </template>
        <template #webApps>
          <NuxtLink :to="localePath('/services/web-applications')">
            {{ $t("portfolio.intro.webApps") }}
          </NuxtLink>
        </template>
        <template #crm>
          <NuxtLink :to="localePath('/services/crm-systems')">
            {{ $t("portfolio.intro.crm") }}
          </NuxtLink>
        </template>
        <template #mobile>
          <NuxtLink :to="localePath('/services/mobile-applications')">
            {{ $t("portfolio.intro.mobile") }}
          </NuxtLink>
        </template>
      </i18n-t>
      <nav
        v-if="industries.length > 1"
        class="filter"
        :aria-label="$t('portfolio.filter.label')"
      >
        <NuxtLink
          :to="industryLink(null)"
          class="filter__chip"
          :class="{ 'filter__chip--active': !activeIndustry }"
          :aria-current="!activeIndustry ? 'page' : undefined"
        >
          {{ $t("portfolio.filter.all") }}
        </NuxtLink>
        <NuxtLink
          v-for="ind in industries"
          :key="ind.slug"
          :to="industryLink(ind.slug)"
          class="filter__chip"
          :class="{ 'filter__chip--active': activeIndustry?.slug === ind.slug }"
          :aria-current="activeIndustry?.slug === ind.slug ? 'page' : undefined"
        >
          {{ ind.label }} <span class="filter__count">{{ ind.count }}</span>
        </NuxtLink>
      </nav>
    </template>
    <template #item="{ item, index }">
      <UiCard
        :item="item"
        :to="`/portfolio/${item.alias}`"
        :featured="index === 0"
        show-text
      />
    </template>
  </UiPageList>
</template>

<style scoped>
.filter {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.5rem;
}

.filter .filter__chip {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-height: 2.5rem;
  padding: 0.5rem 1rem;
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.16 * var(--c-line-k)));
  border-radius: 999px;
  font-size: 0.875rem;
  color: var(--c-ink-1);
  font-weight: 400;
  text-decoration: none;
  transition: border-color 0.2s, color 0.2s, background-color 0.2s;
}

.filter .filter__chip:hover,
.filter .filter__chip:focus-visible {
  border-color: var(--c-accent);
  color: var(--c-ink);
}

.filter .filter__chip--active {
  border-color: var(--c-accent);
  background: rgba(var(--c-accent-rgb), 0.12);
  color: var(--c-ink);
}

.filter__count {
  font-size: 0.75rem;
  color: var(--c-ink-4);
  font-variant-numeric: tabular-nums;
}
</style>