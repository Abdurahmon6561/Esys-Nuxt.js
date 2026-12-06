<script setup lang="ts">
import { computed } from "vue";
import type { AuditCheck } from "../../utils/audit/score.ts";

const props = defineProps<{ check: AuditCheck; showGroup?: boolean }>();
const { t, te } = useI18n();

const base = computed(() => `tools.audit.checks.${props.check.id}`);

// Lists become "a, b, c"; long texts are clipped so a page title of 300
// characters does not blow up the row.
const params = computed(() =>
  Object.fromEntries(
    Object.entries(props.check.value).map(([key, value]) => {
      if (Array.isArray(value)) return [key, value.join(", ") || "—"];
      if (value === null || value === undefined) return [key, "—"];
      const text = String(value);
      return [key, text.length > 140 ? `${text.slice(0, 139)}…` : text];
    }),
  ),
);

const result = computed(() => {
  const { status } = props.check;
  if (status === "skipped") return t("tools.audit.skipped");
  for (const key of [status, status === "good" ? null : "bad"]) {
    if (key && te(`${base.value}.${key}`)) return t(`${base.value}.${key}`, params.value);
  }
  return "";
});

const hasFix = computed(() => ["warn", "fail", "info"].includes(props.check.status));
</script>

<template>
  <li class="row" :class="`row--${check.status}`">
    <details class="row__details">
      <summary class="row__summary">
        <AuditStatusMark :status="check.status" :label="$t(`tools.audit.status.${check.status}`)" />
        <span class="row__text">
          <span class="row__name">
            {{ $t(`${base}.name`) }}
            <span v-if="check.critical && (check.status === 'fail' || check.status === 'warn')" class="row__critical">
              {{ $t("tools.audit.report.critical") }}
            </span>
          </span>
          <span v-if="showGroup" class="row__group">{{ $t(`tools.audit.groups.${check.group}`) }}</span>
          <span class="row__result">{{ result }}</span>
        </span>
        <svg class="row__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </summary>
      <div class="row__fix">
        <p class="row__fix-label">{{ hasFix ? $t("tools.audit.report.fixLabel") : $t(`${base}.name`) }}</p>
        <p>{{ $t(`${base}.fix`) }}</p>
      </div>
    </details>
  </li>
</template>

<style scoped>
.row {
  list-style: none;
  border-top: 1px solid rgba(var(--c-sky-rgb), calc(0.1 * var(--c-line-k)));
}

.row__summary {
  display: grid;
  grid-template-columns: 7.5rem minmax(0, 1fr) 1.25rem;
  gap: 1rem;
  align-items: start;
  padding: 0.95rem 0.25rem;
  cursor: pointer;
  list-style: none;
}

.row__summary::-webkit-details-marker { display: none; }

.row__summary:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 2px;
  border-radius: 6px;
}

.row__summary :deep(.mark) { padding-top: 0.1rem; }

.row__text {
  display: grid;
  gap: 0.2rem;
  min-width: 0;
}

.row__name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--c-strong);
}

.row__critical {
  padding: 0.1rem 0.45rem;
  border-radius: 4px;
  background: color-mix(in srgb, var(--audit-fail) 14%, transparent);
  color: var(--audit-fail);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.row__group {
  font-size: 0.75rem;
  color: rgba(var(--c-ink-rgb), calc(0.5 + 0.5 * var(--c-text-lift)));
}

.row__result {
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--color-text-secondary, var(--c-ink-2));
  overflow-wrap: anywhere;
}

.row__chevron {
  width: 1.25rem;
  height: 1.25rem;
  margin-top: 0.1rem;
  fill: none;
  stroke: rgba(var(--c-ink-rgb), calc(0.45 + 0.55 * var(--c-text-lift)));
  stroke-width: 2;
  stroke-linecap: round;
  transition: transform 0.2s ease;
}

.row__details[open] .row__chevron { transform: rotate(180deg); }

.row__fix {
  margin: 0 0 1rem 8.5rem;
  padding: 0.9rem 1.1rem;
  background: rgba(var(--c-sky-rgb), 0.06);
  border-radius: 12px;
}

.row__fix p {
  margin: 0;
  max-width: 68ch;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--c-ink-0);
}

.row__fix .row__fix-label {
  margin-bottom: 0.3rem;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-sky, var(--c-sky));
}

@media (max-width: 640px) {
  .row__summary {
    grid-template-columns: minmax(0, 1fr) 1.25rem;
  }

  .row__summary :deep(.mark) { grid-column: 1 / -1; }
  .row__fix { margin-left: 0; }
}

@media print {
  .row__chevron { display: none; }
  .row__fix { margin-left: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .row__chevron { transition: none; }
}
</style>
