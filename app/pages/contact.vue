<script setup>
const { t } = useI18n();
const localePath = useLocalePath();
const route = useRoute();
const track = useTrackEvent();
const config = useRuntimeConfig();
const siteUrl = config.public.siteUrl || "https://esys.pro";

const email = "hi@esys.pro";
const phone = "+998 71 200 11 33";
const socials = [SOCIAL_LINKS.telegram, SOCIAL_LINKS.instagram];
// Yandex Maps business card; same office as BUSINESS_DETAILS in schemaOrg.js.
const mapUrl = "https://yandex.uz/maps/org/evolution_systems/8304496559/";

useSeoMeta({
  title: () => t("contact.seo.title"),
  description: () => t("contact.seo.description"),
  ogTitle: () => t("contact.seo.title"),
  ogDescription: () => t("contact.seo.description"),
});

const contactJsonLd = computed(() => {
  const homePath = localePath("/");
  const pageUrl = `${siteUrl}${route.path}`;
  return JSON.stringify([
    {
      "@context": "https://schema.org",
      "@type": "ContactPage",
      url: pageUrl,
      name: t("contact.title"),
      about: { "@id": orgId(siteUrl) },
      isPartOf: { "@id": websiteId(siteUrl) },
    },
    breadcrumbList([
      {
        name: "Evolution Systems",
        url: `${siteUrl}${homePath === "/" ? "" : homePath}`,
      },
      { name: t("footer.links.contact"), url: pageUrl },
    ]),
  ]);
});

useHead(() => ({
  script: [
    {
      key: "contact-schema",
      type: "application/ld+json",
      innerHTML: contactJsonLd.value,
    },
  ],
}));
</script>

<template>
  <main class="contact page--dark">
    <UiPageHeader
      :eyebrow="$t('contact.eyebrow')"
      :title="$t('contact.title')"
      :subtitle="''"
    >
      <template #aside>
        <p class="contact__subtitle">{{ $t("contact.subtitle") }}</p>
      </template>
    </UiPageHeader>

    <div class="contact__inner">
      <div class="contact__form-card">
        <ContactForm />
      </div>

      <aside class="contact__info">
        <a
          :href="`mailto:${email}`"
          class="contact__info-item"
          @click="track('email_click')"
        >
          <span class="contact__info-label">{{ $t("contact.infoEmail") }}</span>
          <span class="contact__info-value">{{ email }}</span>
        </a>
        <a
          :href="`tel:${phone.replace(/\s/g, '')}`"
          class="contact__info-item"
          @click="track('phone_click')"
        >
          <span class="contact__info-label">{{ $t("contact.infoPhone") }}</span>
          <span class="contact__info-value">{{ phone }}</span>
        </a>
        <a
          :href="mapUrl"
          class="contact__info-item"
          target="_blank"
          rel="noopener noreferrer"
          @click="track('map_click')"
        >
          <span class="contact__info-label">{{ $t("contact.infoAddress") }}</span>
          <span class="contact__info-value contact__info-value--text">{{ $t("contact.address") }}</span>
        </a>
        <div class="contact__info-item">
          <span class="contact__info-label">{{ $t("contact.infoHours") }}</span>
          <span class="contact__info-value contact__info-value--text">{{ $t("contact.hours") }}</span>
        </div>
        <a
          v-for="s in socials"
          :key="s.name"
          :href="s.href"
          class="contact__info-item"
          target="_blank"
          rel="noopener noreferrer me"
          @click="track(`${s.name.toLowerCase()}_click`)"
        >
          <span class="contact__info-label">{{ s.name }}</span>
          <span class="contact__info-value">{{ s.handle }}</span>
        </a>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.page--dark {
  background: var(--c-ground-paint);
  color: var(--c-ink);
  min-height: 100vh;
}

.contact__subtitle {
  margin: 0;
  max-width: 50ch;
  font-size: clamp(1rem, 2vw, 1.25rem);
  line-height: 1.5;
  color: var(--c-ink-1);
}

.contact__inner {
  max-width: 1100px;
  margin: 0 auto;
  padding: 0 1.5rem 6rem;
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 3rem;
  align-items: start;
}

@media (max-width: 900px) {
  .contact__inner {
    grid-template-columns: 1fr;
    gap: 2.5rem;
  }
}

.contact__form-card {
  padding: 2.5rem 2.25rem;
  background: rgba(var(--lt-raise-rgb, var(--c-ink-rgb)), calc(0.04 + var(--lt-raise-k, 0)));
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.08 * var(--c-line-k)));
  border-radius: 1.5rem;
}

.contact__info {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.contact__info-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1.75rem;
  text-decoration: none;
  background: rgba(var(--lt-raise-rgb, var(--c-ink-rgb)), calc(0.04 + var(--lt-raise-k, 0)));
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.08 * var(--c-line-k)));
  border-radius: 1.25rem;
  transition: border-color 0.3s ease, background 0.3s ease, transform 0.3s ease;
}

a.contact__info-item:hover {
  border-color: rgba(var(--c-sky-rgb), calc(0.45 * var(--c-line-k)));
  background: rgba(var(--lt-raise-rgb, var(--c-ink-rgb)), calc(0.07 + var(--lt-raise-k, 0)));
  transform: translateY(-3px);
}

.contact__info-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: rgba(var(--c-sky-rgb), calc(0.5 + 0.5 * var(--c-text-lift)));
}

.contact__info-value {
  font-size: 1.125rem;
  font-weight: 500;
  color: var(--c-ink);
}

/* Multi-word values (address, hours) wrap; keep them a step quieter. */
.contact__info-value--text {
  font-size: 1rem;
  line-height: 1.45;
}

@media (max-width: 640px) {
  .contact__inner {
    padding-bottom: 4rem;
  }
  .contact__form-card {
    padding: 2rem 1.5rem;
  }
}
</style>