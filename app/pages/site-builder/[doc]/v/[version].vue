<script setup>
// Archived (or announced) version of a legal document. Never indexed; the
// canonical points at the current document page.
const { api } = useApiService();
const { locale } = useI18n();
const route = useRoute();

const slug = computed(() => String(route.params.doc));
const version = computed(() => String(route.params.version));
if (!isLegalDoc(slug.value) || !/^\d{1,6}$/.test(version.value)) {
  throw createError({ statusCode: 404, message: "Not found", fatal: true });
}

const { data, error } = await useAsyncData(
  () => `legal-${slug.value}-v${version.value}`,
  async () => {
    const doc = await api.get(`legal/${slug.value}/versions/${version.value}`);
    const versions = await api.get(`legal/${slug.value}/versions`).catch(() => null);
    return { doc: doc?.data ?? null, versions: versions?.data ?? [] };
  },
  { watch: [locale, slug, version] }
);

// 5xx/timeouts must not render an empty 200 (indexable, swr-cached).
if (error.value) throw createError(legalPageError(error.value));
if (!data.value?.doc) {
  throw createError({ statusCode: 404, message: "Version not found", fatal: true });
}

const doc = computed(() => data.value?.doc ?? null);
const siteUrl = useRuntimeConfig().public.siteUrl || "https://esys.pro";

useSeoMeta({
  title: () => (doc.value ? `${doc.value.title} (v${doc.value.version})` : undefined),
  description: () => doc.value?.title,
  robots: "noindex, follow",
});

useHead(() => ({
  link: [
    {
      rel: "canonical",
      key: "i18n-canonical",
      href: `${siteUrl}${legalDocPath(doc.value?.locale || locale.value, slug.value)}`,
    },
  ],
}));

// hreflang only for locales that have their own text of this document.
usePageAlternates(() =>
  doc.value?.available_locales?.length
    ? Object.fromEntries(
        doc.value.available_locales.map((loc) => [
          loc,
          legalDocPath(loc, slug.value, version.value),
        ])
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
    archived
  />
</template>
