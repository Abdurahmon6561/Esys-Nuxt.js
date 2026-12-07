<script setup>
// Keep the introduction focused on how the studio works; services and
// portfolio already have dedicated sections above.

// Safe, non-fabricated trust facts only - no invented metrics.
// Each fact gets a line-icon tile (24px grid, stroke-only) so the row reads
// as illustrated cards instead of a bare text table.
const STATS = [
  // 5 service lines - stacked layers
  { key: "s1", paths: ["m12 3 9 4.5-9 4.5-9-4.5z", "m3 12 9 4.5 9-4.5", "m3 16.5 9 4.5 9-4.5"] },
  // three languages - globe
  { key: "s2", paths: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M3 12h18", "M12 3c2.5 2.6 3.75 5.6 3.75 9S14.5 18.4 12 21c-2.5-2.6-3.75-5.6-3.75-9S9.5 5.6 12 3z"] },
  // tech stack - code brackets
  { key: "s3", paths: ["m8 7-5 5 5 5", "m16 7 5 5-5 5", "m13.5 4-3 16"] },
  // support after launch - lifebuoy
  { key: "s4", paths: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z", "m5.6 5.6 3.6 3.6", "m14.8 14.8 3.6 3.6", "m18.4 5.6-3.6 3.6", "m9.2 14.8-3.6 3.6"] },
];
</script>

<template>
  <section class="habout">
    <div class="habout__inner">
      <UiSectionHead :title="$t('homeAbout.title')" />

      <UiReveal class="habout__body">
        <p class="habout__p">{{ $t("homeAbout.p2") }}</p>
      </UiReveal>

      <UiReveal class="habout__stats" tag="ul">
        <li v-for="{ key, paths } in STATS" :key="key" class="habout__stat">
          <span class="habout__stat-icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path v-for="d in paths" :key="d" :d="d" />
            </svg>
          </span>
          <span class="habout__stat-value">
            {{ $t(`homeAbout.stats.${key}.value`) }}
          </span>
          <span class="habout__stat-label">
            {{ $t(`homeAbout.stats.${key}.label`) }}
          </span>
        </li>
      </UiReveal>
    </div>
  </section>
</template>

<style scoped>
.habout {
  background: var(--color-ground, var(--c-ground));
  color: var(--color-text-primary, var(--c-ink));
}

.habout__inner {
  max-width: 900px;
  margin: 0 auto;
  padding: 6rem 1.5rem;
}

.habout__body {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.habout__p {
  margin: 0;
  font-size: 1.0625rem;
  line-height: 1.75;
  color: var(--c-ink-2);
}

/* ── Trust stats row ── */
.habout__stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1.5rem;
  margin: 2rem 0 0;
  padding: 2rem;
  list-style: none;
  border-radius: 1.25rem;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
}

.habout__stat {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}

.habout__stat-icon {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  margin-bottom: 0.5rem;
  border-radius: 0.875rem;
  color: var(--c-accent);
  background: rgba(var(--c-accent-rgb), 0.1);
  border: 1px solid rgba(var(--c-accent-rgb), calc(0.22 * var(--c-line-k)));
}

.habout__stat-icon svg {
  width: 1.375rem;
  height: 1.375rem;
}

.habout__stat-value {
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  line-height: 1.25;
  color: var(--c-strong);
}

.habout__stat-label {
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--c-ink-2);
}

@media (max-width: 640px) {
  .habout__inner {
    padding: 4.5rem 1.5rem;
  }
  .habout__stats {
    grid-template-columns: 1fr 1fr;
    padding: 1.5rem;
    gap: 1.25rem;
  }
}

</style>
