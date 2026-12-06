<script setup lang="ts">
// Two honest tracks: the page checks (what this card waits for) and the
// PageSpeed measurement, which keeps running in the background and may
// finish later than the report appears.
defineProps<{ host: string; speedDone: boolean }>();
</script>

<template>
  <section class="progress" :aria-label="$t('tools.audit.progress.title', { host })">
    <div class="progress__main">
      <h2 class="progress__title">{{ $t("tools.audit.progress.title", { host }) }}</h2>
      <ul class="progress__steps">
        <li class="progress__step progress__step--active" role="status">
          <span class="progress__dot" aria-hidden="true" />
          {{ $t("tools.audit.progress.page") }}
        </li>
        <li class="progress__step" :class="speedDone ? 'progress__step--done' : 'progress__step--active'">
          <span class="progress__dot" aria-hidden="true" />
          {{ $t(speedDone ? "tools.audit.progress.speedTrack.done" : "tools.audit.progress.speedTrack.pending") }}
        </li>
      </ul>
      <p class="progress__note">{{ $t("tools.audit.progress.speedNote") }}</p>
      <div class="progress__bones" aria-hidden="true">
        <span v-for="n in 4" :key="n" class="progress__bone" />
      </div>
    </div>
    <!-- Same phone the report shows; it fills with the site's snapshot there. -->
    <AuditPhoneShot class="progress__phone" :src="null" :host="host" :pending="true" />
  </section>
</template>

<style scoped>
.progress {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 2rem 2.5rem;
  align-items: center;
  padding: 2rem;
  border: 1px solid var(--color-border-subtle, rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k))));
  border-radius: 24px;
  background: var(--color-surface-card, rgba(var(--c-card-rgb), calc(0.45 + var(--c-card-boost))));
}

.progress__title {
  margin: 0 0 1.25rem;
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--c-strong);
  overflow-wrap: anywhere;
}

.progress__steps {
  display: grid;
  gap: 0.8rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.progress__step {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.9375rem;
  color: var(--c-ink);
}

.progress__dot {
  width: 0.75rem;
  height: 0.75rem;
  flex-shrink: 0;
  border-radius: 50%;
  border: 2px solid var(--c-accent);
}

.progress__step--active .progress__dot {
  animation: pulse 1.4s ease-in-out infinite;
}

.progress__step--done .progress__dot {
  border-color: var(--audit-good);
  background: var(--audit-good);
}

.progress__note {
  margin: 1.25rem 0 0;
  font-size: 0.8125rem;
  color: rgba(var(--c-ink-rgb), calc(0.6 + 0.4 * var(--c-text-lift)));
}

.progress__bones {
  display: grid;
  gap: 0.6rem;
  margin-top: 1.75rem;
}

.progress__bone {
  height: 3rem;
  border-radius: 12px;
  background: linear-gradient(90deg, rgba(var(--c-sky-rgb), 0.05), rgba(var(--c-sky-rgb), 0.11), rgba(var(--c-sky-rgb), 0.05));
  background-size: 200% 100%;
  animation: shimmer 1.6s linear infinite;
}

.progress__bone:nth-child(2) { width: 88%; }
.progress__bone:nth-child(3) { width: 94%; }
.progress__bone:nth-child(4) { width: 76%; }

@keyframes pulse {
  50% { box-shadow: 0 0 0 5px rgba(var(--c-accent-rgb), 0.18); }
}

@keyframes shimmer {
  to { background-position: -200% 0; }
}

@media (max-width: 600px) {
  .progress {
    grid-template-columns: 1fr;
    padding: 1.5rem 1.25rem;
  }

  .progress__phone {
    justify-self: center;
    width: 7rem;
  }

  .progress__bones {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .progress__dot, .progress__bone { animation: none; }
}
</style>
