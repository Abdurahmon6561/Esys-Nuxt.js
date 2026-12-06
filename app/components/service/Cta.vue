<script setup>
import { computed } from "vue";

const props = defineProps({
  block: {
    type: Object,
    default: () => ({}),
  },
  context: {
    type: Object,
    default: () => ({}),
  },
});

const { open: openContact } = useContactModal();
const localePath = useLocalePath();

const payload = computed(() => props.block?.payload || {});

const hasContent = computed(() => {
  const p = payload.value;
  return !!(p && (p.title || p.text || p.button_label));
});

const isExternalLink = computed(() => {
  const link = payload.value?.link || "";
  return /^https?:\/\/|^mailto:|^tel:/.test(link);
});
</script>

<template>
  <section v-if="hasContent" class="sblock sblock--cta">
    <div class="sblock__inner">
      <UiReveal tag="div" class="scard cta__card">
        <UiSectionHead
          level="h2"
          :title="payload.title || $t('services.blocks.cta')"
          :subtitle="payload.text"
        />

        <div v-if="payload.button_label" class="cta__actions">
          <button
            v-if="payload.button_action === 'contact' || !payload.button_action"
            type="button"
            class="cta__btn"
            @click="openContact"
          >
            {{ payload.button_label }}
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
          </button>
          <a
            v-else-if="isExternalLink"
            :href="payload.link"
            target="_blank"
            rel="noopener noreferrer"
            class="cta__btn"
          >
            {{ payload.button_label }}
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
          </a>
          <NuxtLink
            v-else-if="payload.link"
            :to="localePath(payload.link)"
            class="cta__btn"
          >
            {{ payload.button_label }}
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
          </NuxtLink>
        </div>
      </UiReveal>
    </div>
  </section>
</template>

<style scoped>
.sblock {
  background: var(--c-ground-paint);
  color: var(--c-ink);
  padding: 4rem 0;
}

.sblock__inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1.5rem;
}

.cta__card {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 3rem 2.5rem;
  border-radius: 24px;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
  overflow: hidden;
  transition:
    transform 0.35s ease,
    border-color 0.35s ease,
    background 0.35s ease;
}

.cta__card:hover {
  border-color: rgba(var(--c-sky-rgb), calc(0.32 * var(--c-line-k)));
  background: rgba(var(--c-card2-rgb), calc(0.55 + var(--c-card-boost)));
}

.cta__card :deep(.shead) {
  margin: 0 0 2rem;
  padding-bottom: 1.5rem;
}

.cta__actions {
  display: flex;
  align-items: center;
}

.cta__btn {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.9rem 2rem;
  border: none;
  border-radius: 999px;
  background: var(--c-fill);
  color: var(--c-on-fill);
  font-family: inherit;
  font-size: 1rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  box-shadow: 0 6px 20px rgba(var(--c-shadow-rgb), calc(0.25 * var(--c-shadow-k)));
  transition:
    transform 0.25s ease,
    background 0.25s ease,
    box-shadow 0.25s ease;
}

.cta__btn svg {
  width: 1.125rem;
  height: 1.125rem;
  transition: transform 0.25s ease;
}

.cta__btn:hover {
  transform: translateY(-2px);
  background: var(--c-fill-hover);
  box-shadow: 0 10px 28px rgba(var(--c-accent-rgb), 0.2);
}

.cta__btn:hover svg {
  transform: translateX(3px);
}

.cta__btn:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 3px;
}

@media (max-width: 640px) {
  .sblock {
    padding: 2.5rem 0;
  }
  .cta__card {
    padding: 2rem 1.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cta__card,
  .cta__btn,
  .cta__btn svg {
    transition: none;
  }
  .cta__btn:hover {
    transform: none;
  }
}
</style>
