<script setup>
// "Related service" cards at the end of a blog post: commercial internal links
// from an article to the service pages it supports (admin `blog_service`).
const props = defineProps({
  // relatedServiceCards() output: [{ title, alias, text, image }]
  services: { type: Array, default: () => [] },
});

const { t } = useI18n();
const localePath = useLocalePath();

const heading = computed(() =>
  props.services.length === 1 ? t("blog.relatedService") : t("blog.relatedServices")
);
</script>

<template>
  <section v-if="services.length" class="rservices" aria-labelledby="related-services-title">
    <h2 id="related-services-title" class="rservices__title">{{ heading }}</h2>
    <UiReveal tag="div" class="rservices__grid" :class="{ 'rservices__grid--single': services.length === 1 }">
      <NuxtLink
        v-for="service in services"
        :key="service.alias"
        :to="localePath(`/services/${service.alias}`)"
        class="rcard"
      >
        <h3 class="rcard__title">{{ service.title }}</h3>
        <p v-if="service.text" class="rcard__text">{{ service.text }}</p>
        <span class="rcard__cta">
          {{ $t("blog.relatedServiceCta") }}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </span>
      </NuxtLink>
    </UiReveal>
  </section>
</template>

<style scoped>
.rservices {
  max-width: 1100px;
  margin: 4rem auto 0;
  border-top: 1px solid rgba(var(--c-sky-rgb), calc(0.14 * var(--c-line-k)));
  padding-top: 3rem;
}

.rservices__title {
  margin: 0 0 2.5rem;
  font-size: clamp(1.5rem, 3vw, 2.25rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--c-ink);
}

.rservices__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: 1.5rem;
}

.rservices__grid--single {
  grid-template-columns: minmax(0, 760px);
}

.rcard {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 2.25rem 2rem;
  border-radius: 24px;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
  text-decoration: none;
  color: inherit;
  transition:
    transform 0.35s ease,
    border-color 0.35s ease,
    background 0.35s ease;
}

.rcard:hover {
  transform: translateY(-4px);
  border-color: rgba(var(--c-sky-rgb), calc(0.32 * var(--c-line-k)));
  background: rgba(var(--c-card2-rgb), calc(0.55 + var(--c-card-boost)));
}

.rcard:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 3px;
}

.rcard__title {
  margin: 0;
  font-size: clamp(1.25rem, 2.4vw, 1.5rem);
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--c-strong);
}

.rcard__text {
  margin: 0;
  flex: 1;
  font-size: 0.9375rem;
  line-height: 1.65;
  color: var(--c-ink-2);
}

.rcard__cta {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  align-self: flex-start;
  margin-top: 0.5rem;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--c-sky);
  transition: color 0.25s ease, gap 0.25s ease;
}

.rcard__cta svg {
  width: 1rem;
  height: 1rem;
}

.rcard:hover .rcard__cta {
  color: var(--c-strong);
  gap: 0.75rem;
}

@media (max-width: 640px) {
  .rcard {
    padding: 1.75rem 1.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .rcard,
  .rcard__cta {
    transition: none;
  }
}
</style>
