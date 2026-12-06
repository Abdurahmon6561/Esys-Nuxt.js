<script setup lang="ts">
import { computed, reactive, ref } from "vue";

const props = withDefaults(
  defineProps<{
    url: string;
    score: number | null;
    problems: string[];
    host?: string;
    /** Top issues of this site (fail before warn), shown as what we will work on. */
    focus?: { id: string; status: string }[];
  }>(),
  { host: "", focus: () => [] },
);
const focusRest = computed(() => Math.max(0, props.problems.length - props.focus.length));
const emit = defineEmits<{ submit: [payload: Record<string, unknown>] }>();
const { locale } = useI18n();
const localePath = useLocalePath();
const track = useTrackEvent();

const form = reactive({ name: "", contact: "" });
const state = ref<"idle" | "sending" | "sent" | "error">("idle");
const started = ref(false);

function start() {
  if (started.value) return;
  started.value = true;
  track("audit_lead_start");
}

async function submit(event: Event) {
  const formEl = event.target as HTMLFormElement;
  if (!formEl.reportValidity() || state.value === "sending") return;
  state.value = "sending";
  const params = new URLSearchParams(window.location.search);
  const utm = Object.fromEntries(
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]
      .filter((key) => params.has(key))
      .map((key) => [key, params.get(key)!.slice(0, 250)]),
  );
  try {
    await $fetch("/api/backend/audit/lead", {
      method: "POST",
      headers: { "Content-Language": locale.value },
      body: {
        name: form.name.trim(),
        contact: form.contact.trim(),
        url: props.url,
        score: props.score ?? undefined,
        problems: props.problems.slice(0, 60),
        locale: locale.value,
        entry_url: window.location.href.slice(0, 2000),
        utm,
      },
    });
    state.value = "sent";
    track("form_submit", { form: "express_audit" });
    emit("submit", { score: props.score });
  } catch {
    state.value = "error";
  }
}
</script>

<template>
  <section class="lead" aria-labelledby="audit-lead-title">
    <div class="lead__copy">
      <h3 id="audit-lead-title" class="lead__title">{{ $t("tools.audit.lead.title") }}</h3>
      <p class="lead__text">{{ $t("tools.audit.lead.text") }}</p>
      <div v-if="focus.length" class="lead__focus">
        <p class="lead__focus-title">{{ $t("tools.audit.lead.focusTitle", { host }) }}</p>
        <ul class="lead__focus-list">
          <li v-for="item in focus" :key="item.id" :class="`lead__focus-item--${item.status}`">
            {{ $t(`tools.audit.checks.${item.id}.name`) }}
          </li>
        </ul>
        <p v-if="focusRest" class="lead__focus-more">{{ $t("tools.audit.lead.focusMore", { n: focusRest }) }}</p>
      </div>
    </div>
    <p v-if="state === 'sent'" class="lead__sent" role="status">{{ $t("tools.audit.lead.sent") }}</p>
    <form v-else class="lead__form" @submit.prevent="submit" @focusin="start">
      <label class="lead__field">
        <span>{{ $t("tools.audit.lead.name") }}</span>
        <input v-model="form.name" type="text" name="name" autocomplete="name" maxlength="100" required>
      </label>
      <label class="lead__field">
        <span>{{ $t("tools.audit.lead.contact") }}</span>
        <input
          v-model="form.contact"
          type="text"
          name="contact"
          autocomplete="tel"
          minlength="5"
          maxlength="200"
          :placeholder="$t('tools.audit.lead.contactPlaceholder')"
          required
        >
      </label>
      <button type="submit" class="lead__submit" :disabled="state === 'sending'">
        {{ state === "sending" ? $t("tools.audit.lead.sending") : $t("tools.audit.lead.submit") }}
      </button>
      <p v-if="state === 'error'" class="lead__error" role="alert">
        {{ $t("tools.audit.lead.error") }}
        <a href="https://t.me/esys_pro" target="_blank" rel="noopener">Telegram</a>
      </p>
      <p class="lead__privacy">
        {{ $t("tools.audit.lead.privacy") }}
        <NuxtLink :to="localePath('/privacy')">{{ $t("tools.audit.lead.privacyLink") }}</NuxtLink>
      </p>
    </form>
  </section>
</template>

<style scoped>
.lead {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
  gap: 2rem 3rem;
  padding: 2.25rem;
  border-radius: 24px;
  border: 1px solid rgba(var(--c-sky-rgb), calc(0.22 * var(--c-line-k)));
  background:
    radial-gradient(120% 140% at 0% 0%, rgba(var(--c-teal-rgb), 0.16), transparent 60%),
    rgba(var(--c-card-rgb), calc(0.5 + var(--c-card-boost)));
}

.lead__title {
  margin: 0 0 0.75rem;
  font-size: clamp(1.35rem, 2.4vw, 1.75rem);
  font-weight: 700;
  line-height: 1.15;
  color: var(--c-strong);
}

.lead__focus {
  margin-top: 1.5rem;
}

.lead__focus-title {
  margin: 0 0 0.75rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--c-strong);
  overflow-wrap: anywhere;
}

.lead__focus-list {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.lead__focus-list li {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  font-size: 0.9375rem;
  line-height: 1.4;
  color: var(--c-ink-0);
}

.lead__focus-list li::before {
  content: "";
  width: 0.55rem;
  height: 0.55rem;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--audit-warn, var(--c-warn));
  transform: translateY(-0.05rem);
}

.lead__focus-list .lead__focus-item--fail::before {
  background: var(--audit-fail, var(--c-danger-2));
}

.lead__focus-more {
  margin: 0.65rem 0 0;
  font-size: 0.8125rem;
  color: rgba(var(--c-ink-rgb), calc(0.62 + 0.38 * var(--c-text-lift)));
}

.lead__text {
  margin: 0;
  max-width: 44ch;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: var(--color-text-secondary, var(--c-ink-2));
}

.lead__form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.9rem;
  align-content: start;
}

.lead__field {
  display: grid;
  gap: 0.4rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--c-ink-0);
}

.lead__field input {
  padding: 0.85rem 1rem;
  border: 1px solid rgba(var(--c-sky-rgb), calc(0.25 * var(--c-line-k)));
  border-radius: 12px;
  background: rgba(var(--lt-panel-rgb, 8, 10, 36), calc(0.8 + var(--c-card-boost)));
  font: inherit;
  font-size: 1rem;
  font-weight: 400;
  color: var(--c-strong);
}

.lead__field input::placeholder {
  color: rgba(var(--c-ink-rgb), calc(0.5 + 0.5 * var(--c-text-lift)));
}

.lead__field input:focus {
  outline: none;
  border-color: var(--c-accent);
  box-shadow: 0 0 0 3px rgba(var(--c-accent-rgb), 0.14);
}

.lead__submit {
  grid-column: 1 / -1;
  padding: 0.95rem 1.5rem;
  border: 0;
  border-radius: 999px;
  background: var(--c-ice);
  font: inherit;
  font-weight: 700;
  color: var(--c-on-fill);
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.lead__submit:hover:not(:disabled) { background: var(--c-fill); }
.lead__submit:disabled { opacity: 0.7; cursor: progress; }

.lead__submit:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 3px;
}

.lead__error,
.lead__privacy {
  grid-column: 1 / -1;
  margin: 0;
  font-size: 0.8125rem;
}

.lead__error { color: var(--audit-fail); }
.lead__privacy { color: rgba(var(--c-ink-rgb), calc(0.55 + 0.45 * var(--c-text-lift))); }

.lead__error a,
.lead__privacy a {
  color: var(--color-sky, var(--c-sky));
  text-underline-offset: 3px;
}

.lead__sent {
  align-self: center;
  margin: 0;
  padding: 1.25rem 1.5rem;
  border-radius: 14px;
  border: 1px solid color-mix(in srgb, var(--audit-good) 45%, transparent);
  color: var(--lt-ink, #e8fff5);
}

@media (max-width: 860px) {
  .lead { grid-template-columns: 1fr; padding: 1.75rem 1.25rem; }
}

@media (max-width: 520px) {
  .lead__form { grid-template-columns: 1fr; }
}

@media print {
  .lead { display: none; }
}
</style>
