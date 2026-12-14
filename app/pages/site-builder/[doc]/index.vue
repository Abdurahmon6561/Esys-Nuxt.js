<script setup>
// Current version of a public legal document (terms, privacy, cookies,
// subprocessors). Indexable; archived versions live under ./v/[version].vue.
const { api } = useApiService();
const { locale } = useI18n();
const route = useRoute();

const slug = computed(() => String(route.params.doc));
if (!isLegalDoc(slug.value)) {
  throw createError({ statusCode: 404, message: "Not found", fatal: true });
}

const { data, error } = await useAsyncData(
  () => `legal-${slug.value}`,
  async () => {
    const doc = await api.get(`legal/${slug.value}`);
    // The archive is secondary: its failure must not break the document.
    const versions = await api.get(`legal/${slug.value}/versions`).catch(() => null);
    return { doc: doc?.data ?? null, versions: versions?.data ?? [] };
  },
  { watch: [locale, slug] }
);

// 5xx/timeouts must not render an empty 200 (indexable, swr-cached).
if (error.value) throw createError(legalPageError(error.value));
if (!data.value?.doc) {
  throw createError({ statusCode: 404, message: "Document not found", fatal: true });
}

const doc = computed(() => data.value?.doc ?? null);
const siteUrl = useRuntimeConfig().public.siteUrl || "https://esys.pro";

// A fallback locale (uz -> ru) is the same text as that locale's own page:
// canonicalise to it and keep this duplicate out of the index.
const servedLocale = computed(() => doc.value?.locale || locale.value);
const isFallback = computed(() => servedLocale.value !== locale.value);

useSeoMeta({
  title: () => doc.value?.title,
  description: () => doc.value?.change_summary || doc.value?.title,
  robots: () => (isFallback.value ? "noindex, follow" : "index, follow"),
});

useHead(() => ({
  link: [
    {
      rel: "canonical",
      key: "i18n-canonical",
      href: `${siteUrl}${legalDocPath(servedLocale.value, slug.value)}`,
    },
  ],
}));

usePageAlternates(() =>
  doc.value?.available_locales?.length
    ? Object.fromEntries(
        doc.value.available_locales.map((loc) => [loc, legalDocPath(loc, slug.value)])
      )
    : null
);
</script>

<template>
  <LegalDocument
    v-if="doc"
    :slug="slug"
    :doc="doc"
    :versions="data.versions"
  />
</template>
