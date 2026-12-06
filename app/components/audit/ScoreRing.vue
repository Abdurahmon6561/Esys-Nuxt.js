<script setup lang="ts">
import { computed } from "vue";
import { scoreBand } from "../../utils/audit/score.ts";

const props = defineProps<{ score: number | null; label: string; outOf: string }>();

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const band = computed(() => (props.score === null ? "none" : scoreBand(props.score)));
const offset = computed(() =>
  props.score === null ? CIRCUMFERENCE : CIRCUMFERENCE * (1 - props.score / 100),
);
</script>

<template>
  <div class="ring" :class="`ring--${band}`" role="img" :aria-label="`${label}: ${score ?? '—'} ${outOf}`">
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle class="ring__track" cx="60" cy="60" :r="RADIUS" />
      <circle
        class="ring__value"
        cx="60"
        cy="60"
        :r="RADIUS"
        :stroke-dasharray="CIRCUMFERENCE"
        :stroke-dashoffset="offset"
      />
    </svg>
    <span class="ring__number" aria-hidden="true">{{ score ?? "—" }}</span>
    <span class="ring__out" aria-hidden="true">{{ outOf }}</span>
  </div>
</template>

<style scoped>
.ring {
  --ring-color: rgba(var(--c-ink-rgb), 0.4);
  position: relative;
  display: grid;
  place-items: center;
  width: 9.5rem;
  aspect-ratio: 1;
  flex-shrink: 0;
}

.ring--good { --ring-color: var(--audit-good); }
.ring--average { --ring-color: var(--audit-warn); }
.ring--poor { --ring-color: var(--audit-fail); }

.ring svg {
  position: absolute;
  inset: 0;
  transform: rotate(-90deg);
}

.ring circle {
  fill: none;
  stroke-width: 9;
}

.ring__track {
  stroke: rgba(var(--c-sky-rgb), calc(0.12 + 0.88 * var(--c-text-lift)));
}

.ring__value {
  stroke: var(--ring-color);
  stroke-linecap: round;
  transition: stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.3s ease;
}

.ring__number {
  margin-top: -0.6rem;
  font-size: 2.75rem;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--c-strong);
}

.ring__out {
  position: absolute;
  bottom: 2.15rem;
  font-size: 0.75rem;
  color: var(--color-text-secondary, var(--c-ink-2));
}

@media (prefers-reduced-motion: reduce) {
  .ring__value { transition: none; }
}
</style>
