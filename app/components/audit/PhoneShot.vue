<script setup lang="ts">
// The visitor's own site as Google's mobile Lighthouse run rendered it.
// While PageSpeed is still running the screen shows a scan placeholder.
defineProps<{
  src: string | null;
  host: string;
  pending: boolean;
  /** Without its own caption (inside the laptop + phone pair). */
  bare?: boolean;
}>();
</script>

<template>
  <figure class="phone" :class="{ 'phone--pending': pending && !src }">
    <div class="phone__body">
      <div class="phone__screen">
        <img v-if="src" class="phone__shot" :src="src" :alt="$t('tools.audit.report.shotAlt', { host })" width="412" height="823">
        <span v-else class="phone__scan" aria-hidden="true" />
      </div>
    </div>
    <figcaption v-if="!bare" class="phone__caption" :role="pending && !src ? 'status' : undefined">
      {{ pending && !src ? $t("tools.audit.report.shotPending") : $t("tools.audit.report.shotCaption") }}
    </figcaption>
  </figure>
</template>

<style scoped>
.phone {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  width: 8.5rem;
  margin: 0;
}

.phone__body {
  width: 100%;
  padding: 0.35rem;
  border-radius: 1.4rem;
  background: linear-gradient(160deg, #3a3f4a, #12151d 45%);
  box-shadow:
    inset 0 0 0 1px rgba(var(--c-fg-rgb), 0.08),
    0 0 0 1px #262a33,
    0 24px 40px -18px rgba(var(--c-shadow-rgb), calc(0.85 * var(--c-shadow-k)));
}

.phone__screen {
  position: relative;
  aspect-ratio: 412 / 823;
  overflow: hidden;
  border-radius: 1.1rem;
  background: #0b1029;
}

.phone__screen::before {
  /* Dynamic-island style camera cut-out. */
  content: "";
  position: absolute;
  top: 0.4rem;
  left: 50%;
  z-index: 1;
  width: 30%;
  height: 0.55rem;
  border-radius: 999px;
  background: #05060a;
  transform: translateX(-50%);
}

.phone__shot {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
  animation: phone-in 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
}

@keyframes phone-in {
  from {
    opacity: 0;
    filter: blur(6px);
  }
}

.phone__scan {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, transparent, rgba(var(--c-teal-soft-rgb), 0.18) 85%, rgba(var(--c-teal-soft-rgb), 0.6) 99%, transparent) 0 0 / 100% 30% no-repeat,
    repeating-linear-gradient(180deg, rgba(var(--c-sky-rgb), 0.06) 0 0.5rem, transparent 0.5rem 1.4rem);
  animation: phone-scan 1.8s cubic-bezier(0.65, 0, 0.35, 1) infinite;
}

@keyframes phone-scan {
  from { background-position: 0 -40%, 0 0; }
  to { background-position: 0 140%, 0 0; }
}

.phone__caption {
  font-size: 0.75rem;
  line-height: 1.35;
  text-align: center;
  color: rgba(var(--c-ink-rgb), calc(0.62 + 0.38 * var(--c-text-lift)));
}

@media (prefers-reduced-motion: reduce) {
  .phone__shot,
  .phone__scan {
    animation: none;
  }
}

@media print {
  .phone__scan {
    display: none;
  }
}
</style>
