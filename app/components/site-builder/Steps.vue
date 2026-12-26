<script setup>
// How it works: four steps in order. Where the browser can tie an animation
// to scrolling, the rail fills as the list comes up the screen; elsewhere it
// is simply drawn.
const { tm, rt } = useI18n();

const steps = computed(() =>
  tm("siteBuilder.steps.items").map((item) => ({ title: rt(item.title), text: rt(item.text) })),
);
</script>

<template>
  <section id="how" class="sb-inner sb-section" tabindex="-1">
    <h2 class="sb-title">{{ $t("siteBuilder.steps.title") }}</h2>
    <ol class="sbs">
      <li v-for="step in steps" :key="step.title" class="sbs__step">
        <h3 class="sbs__title">{{ step.title }}</h3>
        <p class="sbs__text">{{ step.text }}</p>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.sbs {
  position: relative;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 2.5rem;
  margin: 3rem 0 0;
  padding: 0;
  border-top: 2px solid rgba(var(--c-fg-rgb), calc(0.1 * var(--c-line-k)));
  list-style: none;
  counter-reset: step;
  view-timeline: --sbs-steps block;
}

.sbs::before {
  content: "";
  position: absolute;
  inset: -2px 0 auto;
  height: 2px;
  background: var(--c-accent);
  transform-origin: left;
}

.sbs__step {
  padding-top: 1.5rem;
  counter-increment: step;
}

.sbs__title {
  margin: 0;
  font-size: 1.1875rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--c-strong);
}

.sbs__title::before {
  content: counter(step) ". ";
  color: var(--c-accent);
  font-variant-numeric: tabular-nums;
}

.sbs__text {
  margin: 0.75rem 0 0;
  line-height: 1.6;
  color: var(--c-ink-2);
  text-wrap: pretty;
}

@keyframes sbs-fill-across {
  from {
    transform: scaleX(0);
  }
}

@keyframes sbs-fill-down {
  from {
    transform: scaleY(0);
  }
}

@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .sbs::before {
      animation: sbs-fill-across linear both;
      animation-timeline: --sbs-steps;
      animation-range: entry 40% cover 50%;
    }
  }
}

@media (max-width: 900px) {
  .sbs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 2rem 2.5rem;
  }
}

/* One column: the rail runs down the side instead of across the top. */
@media (max-width: 560px) {
  .sbs {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.75rem;
    margin-top: 2.25rem;
    padding-left: 1.25rem;
    border-top: 0;
    border-left: 2px solid rgba(var(--c-fg-rgb), calc(0.1 * var(--c-line-k)));
  }

  .sbs::before {
    inset: 0 auto 0 -2px;
    width: 2px;
    height: auto;
    transform-origin: top;
  }

  .sbs__step {
    padding-top: 0;
  }

  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      .sbs::before {
        animation-name: sbs-fill-down;
        animation-range: entry 30% cover 60%;
      }
    }
  }
}
</style>
