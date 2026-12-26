<script setup>
import { computed, ref } from "vue";

const props = defineProps({
  items: { type: Array, default: null },
  title: { type: String, default: null },
  subtitle: { type: String, default: null },
  // Only the list, for a page that draws the heading and spacing itself.
  bare: { type: Boolean, default: false },
  schema: { type: Boolean, default: true },
});
const emit = defineEmits(["open"]);
const { t, locale } = useI18n();

const FAQ_COUNT = 8;
const items = computed(() => props.items ?? Array.from({ length: FAQ_COUNT }, (_, i) => ({
  question: t(`faq.q${i + 1}.question`),
  answer: t(`faq.q${i + 1}.answer`),
})));

const openIndex = ref(null);

const toggle = (n) => {
  openIndex.value = openIndex.value === n ? null : n;
  if (openIndex.value !== null) emit("open", n);
};

// FAQPage schema - recomputed per locale so search engines get localized Q&A.
useHead(() => ({
  script: props.schema ? [
    {
      key: "faq-jsonld",
      type: "application/ld+json",
      innerHTML: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        inLanguage: locale.value,
        mainEntity: items.value.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      }),
    },
  ] : [],
}));
</script>

<template>
  <component :is="bare ? 'div' : 'section'" class="faq" :class="{ 'faq--bare': bare }">
    <div class="faq__inner">
      <UiSectionHead
        v-if="!bare"
        :eyebrow="$t('faq.eyebrow')"
        :title="title ?? $t('faq.title')"
        :subtitle="subtitle ?? $t('faq.subtitle')"
      />

      <UiReveal tag="div" class="faq__list">
        <div
          v-for="(item, n) in items"
          :key="item.question"
          class="faq__item"
          :class="{ 'is-open': openIndex === n }"
        >
          <button
            :id="`faq-btn-${n}`"
            type="button"
            class="faq__question"
            :aria-expanded="openIndex === n"
            :aria-controls="`faq-answer-${n}`"
            @click="toggle(n)"
          >
            <span>{{ item.question }}</span>
            <svg
              class="faq__chevron"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <div
            :id="`faq-answer-${n}`"
            class="faq__answer"
            role="region"
            :aria-labelledby="`faq-btn-${n}`"
          >
            <div class="faq__answer-inner">
              <p class="faq__answer-text">{{ item.answer }}</p>
            </div>
          </div>
        </div>
      </UiReveal>
    </div>
  </component>
</template>

<style scoped>
.faq {
  background: var(--color-ground, var(--c-ground));
  color: var(--color-text-primary, var(--c-ink));
}

.faq__inner {
  max-width: 900px;
  margin: 0 auto;
  padding: 5rem 1.5rem 7rem;
}

.faq--bare {
  background: none;
}

.faq--bare .faq__inner {
  max-width: none;
  padding: 0;
}

.faq__list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.faq__item {
  border-radius: 18px;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
  overflow: hidden;
  transition: border-color 0.3s ease, background 0.3s ease;
}

.faq__item.is-open {
  border-color: rgba(var(--c-sky-rgb), calc(0.3 * var(--c-line-k)));
  background: rgba(var(--c-card2-rgb), calc(0.55 + var(--c-card-boost)));
}

.faq__question {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  width: 100%;
  padding: 1.35rem 1.5rem;
  border: none;
  background: none;
  font-family: inherit;
  font-size: 1.0625rem;
  font-weight: 600;
  text-align: left;
  color: var(--c-ink);
  cursor: pointer;
  transition: color 0.25s ease;
}

.faq__question:hover {
  color: var(--c-sky);
}

.faq__question:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: -2px;
  border-radius: 18px;
}

.faq__chevron {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  color: rgba(var(--c-sky-rgb), calc(0.7 + 0.3 * var(--c-text-lift)));
  transition: transform 0.3s ease;
}

.faq__item.is-open .faq__chevron {
  transform: rotate(180deg);
}

/* Grid-rows trick animates height without JS measurement. */
.faq__answer {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 0.35s ease;
}

.faq__item.is-open .faq__answer {
  grid-template-rows: 1fr;
}

.faq__answer-inner {
  overflow: hidden;
  min-height: 0;
}

.faq__answer-text {
  margin: 0;
  padding: 0 1.5rem 1.35rem;
  font-size: 0.9375rem;
  line-height: 1.7;
  color: var(--c-ink-2);
}

@media (prefers-reduced-motion: reduce) {
  .faq__item,
  .faq__question,
  .faq__chevron,
  .faq__answer {
    transition: none;
  }
}

@media (max-width: 640px) {
  .faq__inner {
    padding: 3.5rem 1.5rem 5rem;
  }
  .faq__question {
    font-size: 1rem;
    padding: 1.15rem 1.25rem;
  }
  .faq__answer-text {
    padding: 0 1.25rem 1.15rem;
  }
}
</style>
