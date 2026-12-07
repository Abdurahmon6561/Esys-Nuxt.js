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

const STACK = ["s1", "s2", "s3", "s4"];
const ROLES = ["r1", "r2", "r3"];

// Featured cases: brand names are not translated; aliases point at the
// existing portfolio pages (the CMS keeps a 301 if an alias is renamed).
const CASES = [
  { name: "ILENMED", alias: "ilenmed-sait-katalog-postavshhika-medicinskogo-oborudovaniia" },
  { name: "ACG", alias: "asian-chemical-group-acg" },
  { name: "Crystal (glaz.uz)", alias: "oftalmologicheskaya-klinika-crystal-glazuz" },
  { name: "Doner House / UMeat", alias: "umeat-sait-onlain-zakaza-edy-dlia-doner-house" },
  { name: "LAWTAX", alias: "lawtax" },
];

const email = "hi@esys.pro";
const phone = "+998 71 200 11 33";
const telegram = SOCIAL_LINKS.telegram;

// Section copy is still being written: locale values starting with "TODO"
// show up in dev as visible placeholders and are left out of production HTML.
const draft = (key) => {
  const text = t(key);
  return text.startsWith("TODO") && !import.meta.dev ? "" : text;
};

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
      <!-- 1. Intro -->
      <section class="about__section">
        <UiSectionHead :title="$t('about.sections.intro.title')" />
        <UiReveal>
          <p class="about__intro">{{ $t("about.intro") }}</p>
        </UiReveal>
      </section>

      <!-- 2. Approach and stack -->
      <section class="about__section">
        <UiSectionHead :title="$t('about.sections.approach.title')" />
        <p v-if="draft('about.sections.approach.text')" class="about__text">
          {{ draft("about.sections.approach.text") }}
        </p>
        <ul class="about__chips">
          <li v-for="key in STACK" :key="key" class="about__chip">
            {{ $t(`homeAbout.stack.${key}`) }}
          </li>
        </ul>
      </section>

      <!-- 3. Team -->
      <section class="about__section">
        <UiSectionHead :title="$t('about.sections.team.title')" />
        <p v-if="draft('about.sections.team.text')" class="about__text">
          {{ draft("about.sections.team.text") }}
        </p>
        <ul class="about__chips">
          <li v-for="key in ROLES" :key="key" class="about__chip">
            {{ $t(`about.sections.team.roles.${key}`) }}
          </li>
        </ul>
      </section>

      <!-- 4. Cases -->
      <section class="about__section">
        <UiSectionHead :title="$t('about.sections.cases.title')" />
        <p v-if="draft('about.sections.cases.text')" class="about__text">
          {{ draft("about.sections.cases.text") }}
        </p>
        <ul class="about__cases">
          <li v-for="c in CASES" :key="c.alias">
            <NuxtLink :to="localePath(`/portfolio/${c.alias}`)" class="about__case">
              {{ c.name }}
            </NuxtLink>
          </li>
        </ul>
      </section>

      <!-- 5. Process -->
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

      <!-- 6. Values -->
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

      <!-- 7. Contacts -->
      <section class="about__section">
        <UiSectionHead :title="$t('about.sections.contacts.title')" />
        <p v-if="draft('about.sections.contacts.text')" class="about__text">
          {{ draft("about.sections.contacts.text") }}
        </p>
        <ul class="about__contacts">
          <li>
            <span class="about__contact-label">{{ $t("contact.infoEmail") }}</span>
            <a :href="`mailto:${email}`" class="about__contact-value">{{ email }}</a>
          </li>
          <li>
            <span class="about__contact-label">{{ $t("contact.infoPhone") }}</span>
            <a :href="`tel:${phone.replace(/\s/g, '')}`" class="about__contact-value">{{ phone }}</a>
          </li>
          <li>
            <span class="about__contact-label">{{ telegram.name }}</span>
            <a
              :href="telegram.href"
              class="about__contact-value"
              target="_blank"
              rel="noopener noreferrer"
            >{{ telegram.handle }}</a>
          </li>
        </ul>
        <div class="about__cta">
          <UiPillLink to="/contact" :text="$t('about.sections.contacts.link')" />
        </div>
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
  margin: 0;
  max-width: 46ch;
  font-size: clamp(1.1rem, 2.2vw, 1.35rem);
  line-height: 1.65;
  color: var(--c-ink-1);
}

.about__section {
  margin-bottom: 5rem;
}

.about__text {
  margin: 0 0 1.5rem;
  max-width: 62ch;
  font-size: 1.0625rem;
  line-height: 1.7;
  color: var(--c-ink-2);
}

/* ── Stack / roles chips ── */
.about__chips,
.about__cases,
.about__contacts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.about__chip,
.about__case {
  display: inline-flex;
  padding: 0.55rem 1.1rem;
  border-radius: 999px;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.12 * var(--c-line-k)));
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
  font-size: 0.9375rem;
  color: var(--c-ink-1);
}

.about__case {
  color: var(--c-sky);
  text-decoration: none;
  transition: border-color 0.2s ease, color 0.2s ease;
}

.about__case:hover,
.about__case:focus-visible {
  border-color: rgba(var(--c-sky-rgb), 0.6);
  color: var(--c-strong);
}

/* ── Contacts ── */
.about__contacts {
  gap: 1.5rem 3rem;
}

.about__contacts li {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.about__contact-label {
  font-size: 0.8125rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--c-ink-2);
}

.about__contact-value {
  font-size: 1.0625rem;
  color: var(--c-strong);
  text-decoration: none;
}

.about__contact-value:hover {
  color: var(--c-sky);
}

.about__cta {
  margin-top: 2.5rem;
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
  .about__section {
    margin-bottom: 3.5rem;
  }
  .step {
    gap: 1.25rem;
  }
}
</style>
