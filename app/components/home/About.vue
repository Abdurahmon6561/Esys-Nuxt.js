<script setup>
// Keep the introduction focused on how the studio works; services and
// portfolio already have dedicated sections above.

// Safe, non-fabricated trust facts only - no invented metrics.
// Each fact carries its own small illustration (HomeAboutFactArt) that
// encodes the fact itself, so the row reads as four scenes, not four
// copies of one icon tile.
const STATS = ["s1", "s2", "s3", "s4"];

// s1 counts the service lines from the same CMS list as the cards above
// (shared useHomeServices request), so the number can never drift from them.
// Without data it shows a generic value instead of a number.
const { t, te, locale } = useI18n();
const { data: services } = await useHomeServices();
const serviceCount = computed(() => services.value?.data?.length ?? 0);

// Count-up for the s1 number, in step with the illustration's draw-on.
// SSR and no-JS render the final number; JS only rewinds it to 0 while the
// facts are still below the fold, so a visible number never jumps back.
const statsEl = ref(null);
const shownCount = ref(null);
const COUNT_MS = 900;
let countObserver;
let countFrame;

const runCount = (target) => {
  const start = performance.now();
  const tick = (now) => {
    const p = Math.min((now - start) / COUNT_MS, 1);
    const eased = 1 - (1 - p) ** 3;
    shownCount.value = Math.round(target * eased);
    if (p < 1) countFrame = requestAnimationFrame(tick);
    else shownCount.value = null;
  };
  countFrame = requestAnimationFrame(tick);
};

onMounted(() => {
  const el = statsEl.value?.$el ?? statsEl.value;
  const target = serviceCount.value;
  if (!el || !target || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;

  shownCount.value = 0;
  countObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      countObserver.disconnect();
      runCount(target);
    },
    { threshold: 0.5 },
  );
  countObserver.observe(el);
});

onBeforeUnmount(() => {
  countObserver?.disconnect();
  if (countFrame) cancelAnimationFrame(countFrame);
});

const statValue = (key) => {
  if (key !== "s1") return t(`homeAbout.stats.${key}.value`);
  if (!serviceCount.value) return t("homeAbout.stats.s1.fallback");
  return String(shownCount.value ?? serviceCount.value);
};

const statLabel = (key) => {
  if (key !== "s1") return t(`homeAbout.stats.${key}.label`);
  const form = serviceCount.value
    ? new Intl.PluralRules(locale.value).select(serviceCount.value)
    : "other";
  return te(`homeAbout.stats.s1.label.${form}`)
    ? t(`homeAbout.stats.s1.label.${form}`)
    : t("homeAbout.stats.s1.label.other");
};
</script>

<template>
  <section class="habout">
    <div class="habout__inner">
      <UiSectionHead :title="$t('homeAbout.title')" />

      <UiReveal class="habout__body">
        <p class="habout__p">{{ $t("homeAbout.p2") }}</p>
      </UiReveal>

      <UiReveal ref="statsEl" class="habout__stats" tag="ul">
        <li v-for="(key, i) in STATS" :key="key" class="habout__stat" :class="`habout__stat--${key}`">
          <span class="habout__stat-art">
            <HomeAboutFactArt :kind="key" :index="i" />
          </span>
          <span class="habout__stat-value">
            {{ statValue(key) }}
          </span>
          <span class="habout__stat-label">
            {{ statLabel(key) }}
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

/* ── Trust facts: one panel, four illustrated scenes on a shared grid ── */
.habout__stats {
  display: grid;
  /* four equal columns; long values wrap, subgrid keeps captions aligned */
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: auto auto auto;
  margin: 2.5rem 0 0;
  padding: 0;
  list-style: none;
  border-radius: 1.25rem;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
  overflow: hidden;
}

.habout__stat {
  display: grid;
  /* subgrid keeps art, value and label on shared rows across all four */
  grid-row: span 3;
  grid-template-rows: subgrid;
  row-gap: 0.375rem;
  align-content: start;
  min-width: 0;
  padding: 1.75rem 1.25rem;
  transition: background-color 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.habout__stat + .habout__stat {
  border-left: 1px solid rgba(var(--c-fg-rgb), calc(0.07 * var(--c-line-k)));
}

.habout__stat:hover {
  background: rgba(var(--c-accent-rgb), 0.035);
}

.habout__stat-art {
  display: flex;
  align-items: flex-end;
  height: 6rem;
  margin-bottom: 1rem;
}

.habout__stat-value {
  align-self: end;
  font-size: 1.3rem;
  font-weight: 700;
  letter-spacing: -0.015em;
  line-height: 1.2;
  color: var(--c-strong);
  font-variant-numeric: tabular-nums;
  text-wrap: balance;
}

.habout__stat--s1 .habout__stat-value {
  font-size: 2.5rem;
  line-height: 1;
  letter-spacing: -0.03em;
}

.habout__stat-label {
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--c-ink-2);
}

@media (max-width: 940px) {
  .habout__stats {
    grid-template-columns: 1fr 1fr;
    grid-template-rows: repeat(6, auto);
  }
  .habout__stat + .habout__stat {
    border-left: 0;
  }
  .habout__stat:nth-child(even) {
    border-left: 1px solid rgba(var(--c-fg-rgb), calc(0.07 * var(--c-line-k)));
  }
  .habout__stat:nth-child(n + 3) {
    border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.07 * var(--c-line-k)));
  }
}

@media (max-width: 640px) {
  .habout__inner {
    padding: 4.5rem 1.5rem;
  }
}

@media (max-width: 520px) {
  /* stacked list: art left, text right */
  .habout__stats {
    grid-template-columns: 1fr;
    grid-template-rows: none;
  }
  .habout__stat {
    grid-row: auto;
    grid-template-rows: auto auto;
    grid-template-columns: 5.5rem 1fr;
    column-gap: 1.25rem;
    row-gap: 0.25rem;
    align-items: center;
    padding: 1.25rem;
  }
  .habout__stat:nth-child(even) {
    border-left: 0;
  }
  .habout__stat + .habout__stat {
    border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.07 * var(--c-line-k)));
  }
  .habout__stat-art {
    grid-row: span 2;
    height: auto;
    margin: 0;
    align-items: center;
  }
  .habout__stat-value {
    align-self: end;
    font-size: 1.125rem;
  }
  .habout__stat--s1 .habout__stat-value {
    font-size: 1.75rem;
  }
  .habout__stat-label {
    align-self: start;
  }
}
</style>
