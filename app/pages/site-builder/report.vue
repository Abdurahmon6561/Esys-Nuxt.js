<script setup>
// Public complaint form for sites built on the ESYS builder. Client-site
// footers link here as /site-builder/report?url=...&site=... (`site` unused).
// Posts to the backend `sites/reports` endpoint through the Nitro proxy,
// which forwards the visitor IP and Content-Language.
import { ref, reactive, computed } from "vue";
const { api } = useApiService();
const { t } = useI18n();
const route = useRoute();
const abuseEmail = useRuntimeConfig().public.abuseEmail || "abuse@esys.pro";

// noindex and out of the sitemap: a utility page reached from client sites.
useSeoMeta({
  title: () => t("report.title"),
  description: () => t("report.seo"),
  robots: "noindex, nofollow",
});

const urlId = useId();
const categoryId = useId();
const descriptionId = useId();
const emailId = useId();
const formEl = ref(null);
const successEl = ref(null);

const form = reactive({
  url: prefillReportUrl(route.query.url),
  category: "",
  description: "",
  email: "",
});
const touched = reactive({ url: false, category: false, description: false, email: false });
const status = ref("idle"); // idle | sending | success | error
const errorKind = ref("error");

const errors = computed(() => validateReport(form));
const errorText = (field) => {
  const code = errors.value[field];
  if (!code) return "";
  if (code === "required") return t("report.errors.required");
  if (code === "tooShort" || code === "tooLong") return t(`report.errors.${code}`);
  return t(`report.errors.${field}Invalid`);
};
const showError = (field) => touched[field] && !!errors.value[field];

const handleSubmit = async () => {
  if (status.value === "sending") return;
  for (const key of Object.keys(touched)) touched[key] = true;
  if (Object.keys(errors.value).length) {
    await nextTick();
    formEl.value?.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }
  status.value = "sending";
  try {
    const email = form.email.trim();
    await api.post("sites/reports", {
      url: form.url.trim(),
      category: form.category,
      description: form.description.trim(),
      ...(email ? { email } : {}),
    });
    status.value = "success";
    await nextTick();
    successEl.value?.focus();
  } catch (error) {
    errorKind.value = reportErrorKind(error);
    status.value = "error";
  }
};
const failureText = computed(() =>
  errorKind.value === "rateLimited"
    ? t("report.rateLimited")
    : t("report.error", { email: abuseEmail }),
);
</script>
<template>
  <main class="report page--dark">
    <UiPageHeader :eyebrow="$t('report.eyebrow')" :title="$t('report.title')" />
    <div class="report__inner">
      <i18n-t keypath="report.intro" tag="p" class="report__intro" scope="global">
        <template #email>
          <a :href="`mailto:${abuseEmail}`" class="report__link">{{ abuseEmail }}</a>
        </template>
      </i18n-t>
      <div class="report__card">
        <div v-if="status === 'success'" ref="successEl" class="report__success" role="status" tabindex="-1">
          <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true">
            <path d="M20 6L9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <p>{{ $t("report.success") }}</p>
        </div>
        <form v-else ref="formEl" class="report__form" novalidate :aria-busy="status === 'sending'" @submit.prevent="handleSubmit">
          <div class="report__field">
            <label class="report__label" :for="urlId">{{ $t("report.url") }} <span aria-hidden="true">*</span></label>
            <input
              :id="urlId"
              v-model="form.url"
              type="url"
              class="report__input"
              :class="{ 'is-invalid': showError('url') }"
              :placeholder="$t('report.urlPlaceholder')"
              maxlength="500"
              required
              :aria-invalid="showError('url') ? 'true' : undefined"
              :aria-describedby="showError('url') ? `${urlId}-err` : undefined"
              @blur="touched.url = true"
            />
            <span v-if="showError('url')" :id="`${urlId}-err`" class="report__error" role="alert">{{ errorText("url") }}</span>
          </div>
          <div class="report__field">
            <label class="report__label" :for="categoryId">{{ $t("report.category") }} <span aria-hidden="true">*</span></label>
            <select
              :id="categoryId"
              v-model="form.category"
              class="report__input report__select"
              :class="{ 'is-invalid': showError('category') }"
              required
              :aria-invalid="showError('category') ? 'true' : undefined"
              :aria-describedby="showError('category') ? `${categoryId}-err` : undefined"
              @blur="touched.category = true"
            >
              <option value="" disabled>{{ $t("report.categoryPlaceholder") }}</option>
              <option v-for="key in ABUSE_CATEGORIES" :key="key" :value="key">{{ $t(`report.categories.${key}`) }}</option>
            </select>
            <span v-if="showError('category')" :id="`${categoryId}-err`" class="report__error" role="alert">{{ errorText("category") }}</span>
          </div>
          <div class="report__field">
            <label class="report__label" :for="descriptionId">{{ $t("report.description") }} <span aria-hidden="true">*</span></label>
            <textarea
              :id="descriptionId"
              v-model="form.description"
              rows="6"
              maxlength="5000"
              class="report__input report__textarea"
              :class="{ 'is-invalid': showError('description') }"
              :placeholder="$t('report.descriptionPlaceholder')"
              required
              :aria-invalid="showError('description') ? 'true' : undefined"
              :aria-describedby="showError('description') ? `${descriptionId}-err` : undefined"
              @blur="touched.description = true"
            />
            <span v-if="showError('description')" :id="`${descriptionId}-err`" class="report__error" role="alert">{{ errorText("description") }}</span>
          </div>
          <div class="report__field">
            <label class="report__label" :for="emailId">{{ $t("report.email") }} · {{ $t("report.emailHint") }}</label>
            <input
              :id="emailId"
              v-model="form.email"
              type="email"
              class="report__input"
              :class="{ 'is-invalid': showError('email') }"
              :placeholder="$t('contact.emailPlaceholder')"
              autocomplete="email"
              maxlength="255"
              :aria-invalid="showError('email') ? 'true' : undefined"
              :aria-describedby="showError('email') ? `${emailId}-err` : undefined"
              @blur="touched.email = true"
            />
            <span v-if="showError('email')" :id="`${emailId}-err`" class="report__error" role="alert">{{ errorText("email") }}</span>
          </div>
          <p v-if="status === 'error'" class="report__error" role="alert">{{ failureText }}</p>
          <button type="submit" class="report__submit" :disabled="status === 'sending'">
            {{ status === "sending" ? $t("report.sending") : $t("report.submit") }}
          </button>
        </form>
      </div>
    </div>
  </main>
</template>
<style scoped>
.page--dark {
  background: var(--c-ground-paint);
  color: var(--c-ink);
  min-height: 100vh;
}
.report__intro {
  margin: 0 0 2rem;
  max-width: 50ch;
  font-size: clamp(1rem, 2vw, 1.25rem);
  line-height: 1.5;
  color: var(--c-ink-1);
}
.report__inner {
  max-width: 720px;
  margin: 0 auto;
  padding: 0 1.5rem 6rem;
}
.report__card {
  padding: 2.5rem 2.25rem;
  background: rgba(var(--lt-raise-rgb, var(--c-ink-rgb)), calc(0.04 + var(--lt-raise-k, 0)));
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.08 * var(--c-line-k)));
  border-radius: 1.5rem;
}
@media (max-width: 560px) {
  .report__card {
    padding: 1.75rem 1.25rem;
  }
}
.report__form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.report__field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.report__label {
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: rgba(var(--c-ink-rgb), calc(0.7 + 0.3 * var(--c-text-lift)));
}
.report__input {
  width: 100%;
  padding: 0.85rem 1rem;
  font-family: inherit;
  font-size: 1rem;
  color: var(--c-ink);
  background: rgba(var(--c-ink-rgb), 0.05);
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.14 * var(--c-line-k)));
  border-radius: 0.75rem;
  transition: border-color 0.2s ease, background 0.2s ease;
}
.report__input::placeholder {
  color: var(--c-ink-2);
}
.report__input:focus {
  outline: none;
  border-color: rgba(var(--c-accent-rgb), calc(0.55 * var(--c-line-k)));
  background: rgba(var(--c-ink-rgb), 0.08);
}
.report__input.is-invalid {
  border-color: rgba(var(--c-danger-rgb), 0.6);
}
.report__select {
  cursor: pointer;
}
/* Native option popups ignore the translucent field background. */
.report__select option {
  color: var(--c-ink);
  background: var(--c-ground-paint, Canvas);
}
.report__textarea {
  resize: vertical;
  min-height: 140px;
}
.report__error {
  margin: 0;
  color: var(--c-danger);
  font-size: 0.875rem;
  line-height: 1.5;
}
.report__submit {
  min-height: 48px;
  align-self: flex-start;
  padding: 0.85rem 1.75rem;
  font-family: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--c-on-fill);
  background: var(--c-fill);
  border: none;
  border-radius: 999px;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(var(--c-shadow-rgb), calc(0.18 * var(--c-shadow-k)));
  transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}
.report__submit:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 4px;
}
.report__submit:hover:not(:disabled) {
  transform: translateY(-2px);
  background: var(--c-fill-hover);
}
.report__submit:disabled {
  opacity: 0.6;
  cursor: progress;
}
.report__success {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem 1rem;
  text-align: center;
  color: var(--c-accent);
}
.report__success:focus {
  outline: none;
}
.report__link {
  color: var(--c-accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.report__success p {
  margin: 0;
  font-size: 1.0625rem;
  color: var(--c-ink);
}
</style>
