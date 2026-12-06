<script setup lang="ts">
import type { AuditError } from "../../composables/useExpressAudit.ts";

const model = defineModel<string>({ required: true });
defineProps<{ busy: boolean; error: AuditError | null }>();
const emit = defineEmits<{ submit: [] }>();
</script>

<template>
  <form class="form" novalidate @submit.prevent="emit('submit')">
    <label class="form__label" for="audit-url">{{ $t("tools.audit.form.label") }}</label>
    <div class="form__row" :class="{ 'form__row--error': error }">
      <svg class="form__icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
      <input
        id="audit-url"
        v-model="model"
        class="form__input"
        type="text"
        inputmode="url"
        autocomplete="url"
        autocapitalize="none"
        spellcheck="false"
        enterkeyhint="go"
        maxlength="2048"
        :placeholder="$t('tools.audit.form.placeholder')"
        :aria-invalid="error === 'invalid' ? 'true' : undefined"
        :aria-describedby="error ? 'audit-error audit-hint' : 'audit-hint'"
        required
      >
      <button type="submit" class="form__submit" :disabled="busy">
        <span v-if="busy" class="form__spinner" aria-hidden="true" />
        {{ busy ? $t("tools.audit.form.running") : $t("tools.audit.form.submit") }}
      </button>
    </div>
    <p v-if="error" id="audit-error" class="form__error" role="alert">
      {{ $t(`tools.audit.form.errors.${error}`) }}
    </p>
    <p id="audit-hint" class="form__hint">{{ $t("tools.audit.form.hint") }}</p>
  </form>
</template>

<style scoped>
.form {
  max-width: 44rem;
}

.form__label {
  display: block;
  margin-bottom: 0.6rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--c-ink-0);
}

.form__row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.45rem 0.45rem 0.45rem 1.1rem;
  border: 1px solid rgba(var(--c-sky-rgb), calc(0.28 * var(--c-line-k)));
  border-radius: 999px;
  background: rgba(var(--lt-panel-rgb, 8, 10, 36), calc(0.85 + var(--c-card-boost)));
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.form__row:focus-within {
  border-color: var(--c-accent);
  box-shadow: 0 0 0 4px rgba(var(--c-accent-rgb), 0.14);
}

.form__row--error,
.form__row--error:focus-within {
  border-color: var(--audit-fail);
}

.form__row--error:focus-within {
  box-shadow: 0 0 0 4px rgba(var(--c-danger-2-rgb), 0.16);
}

.form__icon {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  fill: none;
  stroke: rgba(var(--c-sky-rgb), calc(0.7 + 0.3 * var(--c-text-lift)));
  stroke-width: 1.6;
}

.form__input {
  flex: 1;
  min-width: 0;
  padding: 0.7rem 0.25rem;
  border: 0;
  background: transparent;
  font: inherit;
  font-size: 1.0625rem;
  color: var(--c-strong);
}

.form__input::placeholder {
  color: rgba(var(--c-ink-rgb), calc(0.5 + 0.5 * var(--c-text-lift)));
}

.form__input:focus {
  outline: none;
}

.form__submit {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  flex-shrink: 0;
  padding: 0.85rem 1.6rem;
  border: 0;
  border-radius: 999px;
  background: var(--c-ice);
  font: inherit;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--c-on-fill);
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.2s ease;
}

.form__submit:hover:not(:disabled) {
  background: var(--c-fill);
}

.form__submit:active:not(:disabled) {
  transform: translateY(1px);
}

.form__submit:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 3px;
}

.form__submit:disabled {
  cursor: progress;
  opacity: 0.75;
}

.form__spinner {
  width: 0.95rem;
  height: 0.95rem;
  border: 2px solid rgba(var(--lt-on-fill-rgb, 7, 20, 42), 0.25);
  border-top-color: var(--c-on-fill);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.form__error {
  margin: 0.75rem 0 0;
  font-size: 0.875rem;
  color: var(--audit-fail);
}

.form__hint {
  margin: 0.75rem 0 0;
  max-width: 60ch;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: rgba(var(--c-ink-rgb), calc(0.55 + 0.45 * var(--c-text-lift)));
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 560px) {
  .form__row {
    flex-wrap: wrap;
    padding: 0.45rem;
    border-radius: 18px;
  }

  .form__icon { margin-left: 0.6rem; }

  .form__submit {
    flex-basis: 100%;
    justify-content: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .form__spinner { animation-duration: 2.4s; }
  .form__row, .form__submit { transition: none; }
}
</style>
