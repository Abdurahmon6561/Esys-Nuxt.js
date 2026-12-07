<script setup>
// Outlined pill link with a trailing arrow - section "see all" CTA
// (home services and portfolio share it so both read as one control).
const props = defineProps({
  to: { type: String, required: true },
  text: { type: String, required: true },
});

const localePath = useLocalePath();
const target = computed(() => localePath(props.to));
</script>

<template>
  <NuxtLink :to="target" class="pill-link">
    {{ text }}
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
</template>

<style scoped>
.pill-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.875rem 2rem;
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.4 * var(--c-line-k)));
  border-radius: 999px;
  font-size: 1rem;
  font-weight: 600;
  text-decoration: none;
  color: var(--c-ink);
  transition: border-color 0.2s ease, background 0.2s ease;
}

.pill-link:hover {
  border-color: var(--c-ink);
  background: rgba(var(--c-ink-rgb), 0.08);
}

.pill-link:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 3px;
}

.pill-link svg {
  width: 1rem;
  height: 1rem;
  transition: transform 0.2s ease;
}

.pill-link:hover svg {
  transform: translateX(2px);
}

@media (max-width: 640px) {
  .pill-link {
    justify-content: center;
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pill-link,
  .pill-link svg {
    transition: none;
  }
  .pill-link:hover svg {
    transform: none;
  }
}
</style>
