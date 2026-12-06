<script setup lang="ts">
import type { CheckStatus } from "../../utils/audit/score.ts";

// Shape + colour + text: status never relies on colour alone.
defineProps<{ status: CheckStatus; label: string }>();
</script>

<template>
  <span class="mark" :class="`mark--${status}`">
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path v-if="status === 'good'" d="m3.5 8.5 3 3 6-7" />
      <path v-else-if="status === 'warn'" d="M8 4v5M8 11.5v.5" />
      <path v-else-if="status === 'fail'" d="m4.5 4.5 7 7m0-7-7 7" />
      <path v-else-if="status === 'info'" d="M8 7v5M8 4.5v.5" />
      <path v-else d="M4 8h8" />
    </svg>
    <span class="mark__label">{{ label }}</span>
  </span>
</template>

<style scoped>
.mark {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
  color: var(--mark-color);
}

.mark svg {
  width: 1.15rem;
  height: 1.15rem;
  padding: 0.15rem;
  border-radius: 50%;
  background: color-mix(in srgb, var(--mark-color) 16%, transparent);
  fill: none;
  stroke: currentColor;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.mark--good { --mark-color: var(--audit-good); }
.mark--warn { --mark-color: var(--audit-warn); }
.mark--fail { --mark-color: var(--audit-fail); }
.mark--info { --mark-color: var(--color-sky, #a9d6e5); }
.mark--skipped { --mark-color: rgba(238, 241, 247, 0.5); }
</style>
