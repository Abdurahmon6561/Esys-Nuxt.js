<script setup>
// ESYS Sites landing. The builder is open by invitation only, so the page
// collects early-access requests. When registration opens, point the buttons
// at the cabinet and revise the copy under `siteBuilder` in the locales.
// The limits of the free plan are written in that copy: keep them in step
// with the plan in the admin.
import { SITE_BUILDER_EXAMPLES, defaultExample, exampleImage } from "~/utils/siteBuilderExamples";

// The page ends with its own request form: the footer leaves out the studio's call to action.
definePageMeta({ footerCta: false });

const GUIDES = [
  { id: "guide", alias: "kak-sozdat-sait-v-uzbekistane-5-sposobov-ceny-i-sroki" },
  { id: "free", alias: "sait-za-0-sum-cto-mozno-sdelat-besplatno-a-za-cto-vse-ravno-pridetsia-platit" },
  { id: "first", alias: "pervyi-sait-dlia-novogo-biznesa-cto-sdelat-v-pervyi-mesiac" },
];

const { t, tm, rt, locale } = useI18n();
const localePath = useLocalePath();
const siteUrl = useRuntimeConfig().public.siteUrl || "https://esys.pro";
const ogImage = computed(() => `${siteUrl}/images/site-builder/og-${locale.value}.jpg?v=2`);

const list = (key) => tm(key).map((item) => rt(item));
const included = computed(() =>
  tm("siteBuilder.included.items").map((item) => ({ name: rt(item.name), text: rt(item.text) })),
);
const faqItems = computed(() =>
  tm("siteBuilder.faq.items").map((item) => ({ question: rt(item.question), answer: rt(item.answer) })),
);

// Scrolls to a block of this page and moves the keyboard there too. On a
// touch screen the form field is not focused, so the keyboard does not jump up.
// A click meant for a new tab or window is left to the browser.
const jump = (event, id, field = false) => {
  const target = document.getElementById(id);
  if (!target || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  history.pushState(history.state, "", `#${id}`); // Back returns to where the visitor was
  const input = field && window.matchMedia("(pointer: fine)").matches ? target.querySelector("input") : null;
  (input ?? target).focus({ preventScroll: true });
};

useSeoMeta({
  title: () => t("siteBuilder.seo.title"),
  description: () => t("siteBuilder.seo.description"),
  ogTitle: () => t("siteBuilder.seo.title"),
  ogDescription: () => t("siteBuilder.seo.description"),
  ogType: "website",
  ogImage: () => ogImage.value,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: () => t("siteBuilder.seo.imageAlt"),
  twitterCard: "summary_large_image",
});

const pageJsonLd = computed(() => {
  const pageUrl = `${siteUrl}${localePath("/site-builder")}`;
  const homePath = localePath("/");
  const breadcrumb = {
    ...breadcrumbList([
      { name: "Evolution Systems", url: `${siteUrl}${homePath === "/" ? "" : homePath}` },
      { name: "ESYS Sites", url: pageUrl },
    ]),
    "@id": `${pageUrl}#breadcrumb`,
  };
  return JSON.stringify([
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      name: t("siteBuilder.seo.title"),
      description: t("siteBuilder.seo.description"),
      url: pageUrl,
      inLanguage: locale.value,
      isPartOf: { "@id": websiteId(siteUrl) },
      publisher: { "@id": orgId(siteUrl) },
      breadcrumb: { "@id": breadcrumb["@id"] },
      primaryImageOfPage: ogImage.value,
      mainEntity: { "@id": `${pageUrl}#app` },
    },
    breadcrumb,
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      "@id": `${pageUrl}#app`,
      name: "ESYS Sites",
      url: pageUrl,
      description: t("siteBuilder.seo.description"),
      applicationCategory: "BusinessApplication",
      browserRequirements: "Requires JavaScript",
      inLanguage: ["ru", "uz", "en"],
      image: ogImage.value,
      featureList: included.value.map((item) => item.name),
      provider: { "@id": orgId(siteUrl) },
      offers: {
        "@type": "Offer",
        name: t("siteBuilder.plans.free.name"),
        price: "0",
        priceCurrency: "UZS",
        availability: "https://schema.org/LimitedAvailability",
      },
    },
  ]);
});

useHead(() => ({
  link: [
    // The first example is in view at once on a wide screen only.
    {
      key: "site-builder-example",
      rel: "preload",
      as: "image",
      href: exampleImage(SITE_BUILDER_EXAMPLES[defaultExample(locale.value)].id, "desktop"),
      media: "(min-width: 1101px)",
      fetchpriority: "high",
    },
  ],
  script: [{ key: "site-builder-schema", type: "application/ld+json", innerHTML: pageJsonLd.value }],
}));
</script>

<template>
  <main class="sb">
    <section class="sb-hero">
      <div class="sb-hero__copy">
        <h1 class="sb-hero__title">{{ $t("siteBuilder.hero.title") }}</h1>
        <div>
          <p class="sb-hero__text">{{ $t("siteBuilder.hero.text") }}</p>
          <div class="sb-hero__actions">
            <a href="#early-access" class="sb-btn" @click="jump($event, 'early-access', true)">
              {{ $t("siteBuilder.hero.cta") }}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </a>
            <a href="#how" class="sb-hero__how" @click="jump($event, 'how')">
              {{ $t("siteBuilder.hero.how") }}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 5v14" />
                <path d="m19 12-7 7-7-7" />
              </svg>
            </a>
          </div>
          <p class="sb-hero__note">{{ $t("siteBuilder.hero.note") }}</p>
        </div>
      </div>
      <SiteBuilderDemo class="sb-hero__demo" />
    </section>

    <SiteBuilderSteps />

    <SiteBuilderChat />

    <section class="sb-inner sb-section">
      <h2 class="sb-title">{{ $t("siteBuilder.included.title") }}</h2>
      <dl class="sb-included">
        <div v-for="item in included" :key="item.name" class="sb-included__item">
          <dt>{{ item.name }}</dt>
          <dd>{{ item.text }}</dd>
        </div>
      </dl>
    </section>

    <section class="sb-inner sb-section">
      <h2 class="sb-title">{{ $t("siteBuilder.plans.title") }}</h2>
      <div class="sb-plans">
        <div class="sb-plans__free">
          <div class="sb-plans__head">
            <h3 class="sb-plans__name">{{ $t("siteBuilder.plans.free.name") }}</h3>
            <p class="sb-plans__price">{{ $t("siteBuilder.plans.free.price") }}</p>
          </div>
          <p class="sb-plans__text">{{ $t("siteBuilder.plans.free.text") }}</p>
          <ul class="sb-plans__points">
            <li v-for="point in list('siteBuilder.plans.free.points')" :key="point">{{ point }}</li>
          </ul>
          <p class="sb-plans__missing">{{ $t("siteBuilder.plans.free.missing") }}</p>
          <a href="#early-access" class="sb-btn" @click="jump($event, 'early-access', true)">
            {{ $t("siteBuilder.hero.cta") }}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </a>
        </div>
        <div class="sb-plans__company">
          <h3 class="sb-plans__name">{{ $t("siteBuilder.plans.company.name") }}</h3>
          <p class="sb-plans__text">{{ $t("siteBuilder.plans.company.text") }}</p>
        </div>
      </div>
    </section>

    <section class="sb-inner sb-section">
      <h2 class="sb-title">{{ $t("siteBuilder.choose.title") }}</h2>
      <p class="sb-lead">{{ $t("siteBuilder.choose.text") }}</p>
      <div class="sb-choose">
        <div>
          <h3 class="sb-choose__name">{{ $t("siteBuilder.choose.builder.title") }}</h3>
          <ul class="sb-choose__points">
            <li v-for="point in list('siteBuilder.choose.builder.points')" :key="point">{{ point }}</li>
          </ul>
        </div>
        <div>
          <h3 class="sb-choose__name">{{ $t("siteBuilder.choose.studio.title") }}</h3>
          <ul class="sb-choose__points">
            <li v-for="point in list('siteBuilder.choose.studio.points')" :key="point">{{ point }}</li>
          </ul>
          <p class="sb-choose__links">
            <NuxtLink :to="localePath('/services')" class="sb-link">{{ $t("siteBuilder.choose.links.services") }}</NuxtLink>
            <NuxtLink :to="localePath('/pricing')" class="sb-link">{{ $t("siteBuilder.choose.links.pricing") }}</NuxtLink>
          </p>
        </div>
      </div>
      <div class="sb-guides">
        <h3 class="sb-guides__title">{{ $t("siteBuilder.choose.guides") }}</h3>
        <ul class="sb-guides__list">
          <li v-for="guide in GUIDES" :key="guide.id">
            <NuxtLink :to="localePath(`/blog/${guide.alias}`)" class="sb-link">
              {{ $t(`siteBuilder.choose.links.${guide.id}`) }}
            </NuxtLink>
          </li>
        </ul>
      </div>
    </section>

    <section class="sb-inner sb-section sb-faq">
      <div class="sb-faq__head">
        <h2 class="sb-title">{{ $t("siteBuilder.faq.title") }}</h2>
        <p class="sb-lead">{{ $t("siteBuilder.faq.subtitle") }}</p>
      </div>
      <Faq bare :items="faqItems" />
    </section>

    <section id="early-access" class="sb-inner sb-section sb-access" tabindex="-1">
      <div>
        <h2 class="sb-title">{{ $t("siteBuilder.access.title") }}</h2>
        <p class="sb-lead">{{ $t("siteBuilder.access.text") }}</p>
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

<style src="~/components/site-builder/site-builder.css"></style>

<style scoped>
/* Hero */
.sb-hero {
  /* Air under the pinned menu: more on a tall screen, less where the example would leave the first view. */
  padding-block: clamp(8rem, 16svh, 11rem) 3.5rem;
}

/* The title on one side, what to do about it on the other; the example takes the full width below. */
.sb-hero__copy {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 2rem 3rem;
  align-items: start;
  width: min(100% - 3rem, 84rem); /* as wide as the example below */
  margin-inline: auto;
}

.sb-hero__title {
  margin: 0;
  font-size: clamp(2.25rem, 1.2rem + 3vw, 3.5rem);
  font-weight: 700;
  line-height: 1.06;
  letter-spacing: -0.03em;
  color: var(--c-strong);
  text-wrap: balance;
}

.sb-hero__text {
  max-width: 46ch;
  margin: 0.375rem 0 0;
  font-size: 1.125rem;
  line-height: 1.6;
  color: var(--c-ink-1);
  text-wrap: pretty;
}

.sb-hero__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.5rem;
  margin-top: 1.5rem;
}

.sb-hero__how {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  color: var(--c-ink);
  font-weight: 600;
  text-decoration: none;
}

.sb-hero__how svg {
  width: 1.125rem;
  height: 1.125rem;
  color: var(--c-accent);
  transition: transform 0.25s ease;
}

.sb-hero__how:hover svg {
  transform: translateY(3px);
}

.sb-hero__how:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 3px;
}

.sb-hero__note {
  max-width: 58ch;
  margin: 1rem 0 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--c-ink-2);
}

/* What every site has */
.sb-included {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 4rem;
  margin: 2.5rem 0 0;
}

.sb-included__item {
  display: grid;
  grid-template-columns: minmax(0, 13rem) minmax(0, 1fr);
  gap: 1.5rem;
  padding-block: 1.125rem;
  border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.1 * var(--c-line-k)));
  line-height: 1.5;
}

.sb-included__item dt {
  font-weight: 600;
  color: var(--c-strong);
}

.sb-included__item dd {
  margin: 0;
  color: var(--c-ink-2);
  text-wrap: pretty;
}

/* Price */
.sb-plans {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 3rem;
  margin-top: 2.5rem;
}

.sb-plans__free {
  padding: 2.5rem;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
  border-radius: 1.25rem;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
}

.sb-plans__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem 1.5rem;
}

.sb-plans__name {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.25;
  color: var(--c-strong);
}

.sb-plans__price {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--c-accent);
  font-variant-numeric: tabular-nums;
}

.sb-plans__text {
  max-width: 52ch;
  margin: 0.75rem 0 0;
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

/* What the plan does not have yet, said on the card and not only in the answers below. */
.sb-plans__missing {
  margin: 1.5rem 0 2rem;
  padding-top: 1.25rem;
  border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.1 * var(--c-line-k)));
  line-height: 1.5;
  color: var(--c-ink-2);
}

.sb-plans__points li::marker,
.sb-choose__points li::marker {
  color: var(--c-accent);
}

.sb-plans__company {
  align-self: start;
  margin-top: 2.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.1 * var(--c-line-k)));
}

/* Builder or studio */
.sb-choose {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4rem;
  margin-top: 2.5rem;
}

.sb-choose__name {
  margin: 0;
  padding-bottom: 1rem;
  border-bottom: 1px solid rgba(var(--c-fg-rgb), calc(0.1 * var(--c-line-k)));
  font-size: 1.1875rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--c-strong);
}

.sb-choose__points {
  display: grid;
  gap: 0.75rem;
  margin: 1.25rem 0 0;
  padding-left: 1.1rem;
  line-height: 1.55;
  color: var(--c-ink-1);
}

.sb-choose__links {
  display: flex;
  flex-wrap: wrap;
  gap: 0 1.75rem;
  margin: 0.75rem 0 0;
  font-weight: 600;
}

/* Links that stand alone get a finger-sized height. */
.sb-choose__links .sb-link,
.sb-guides__list .sb-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
}

.sb-guides {
  margin-top: 3rem;
  padding-top: 1.5rem;
  border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.1 * var(--c-line-k)));
}

.sb-guides__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: var(--c-ink-2);
}

.sb-guides__list {
  display: grid;
  margin: 0.25rem 0 0;
  padding: 0;
  list-style: none;
  line-height: 1.5;
}

/* Questions: the heading stays in view while the list is read */
.sb-faq {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  gap: 3rem;
  align-items: start;
}

.sb-faq__head {
  position: sticky;
  top: 6.5rem;
}

/* Early access */
.sb-access {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  gap: 3rem;
  padding-bottom: 7rem;
}

.sb-hero__demo {
  margin-top: 2.5rem;
}

@media (max-width: 900px) {
  .sb-hero__copy {
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }
}

@media (max-width: 900px) {
  .sb-included,
  .sb-plans,
  .sb-choose,
  .sb-faq,
  .sb-access {
    grid-template-columns: minmax(0, 1fr);
  }

  .sb-faq__head {
    position: static;
  }

  .sb-plans,
  .sb-choose {
    gap: 2.5rem;
  }

  .sb-plans__company {
    margin-top: 0;
  }
}

@media (max-width: 560px) {
  .sb-included__item {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.25rem;
  }

  .sb-plans__free {
    padding: 1.5rem;
  }

  .sb-plans__points {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .sb-hero__how svg {
    transition: none;
  }

  .sb-hero__how:hover svg {
    transform: none;
  }
}
</style>
