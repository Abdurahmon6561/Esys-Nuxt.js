<script setup>
// Contact form - posts to the backend `feedback` endpoint
// (PageController@feedback → { name, contact, email, subject, message }).
// Used inside ContactModal, on /contact and, as the `compact` variant (no
// email or subject field, the subject is fixed), on product landings.
import { ref, reactive, computed } from "vue";

const props = defineProps({
  compact: { type: Boolean, default: false },
  subject: { type: String, default: "" },
  messageLabel: { type: String, default: "" },
  messagePlaceholder: { type: String, default: "" },
  submitLabel: { type: String, default: "" },
  successText: { type: String, default: "" },
});

const { api } = useApiService();
const { t } = useI18n();
const localePath = useLocalePath();
const consentErrorId = useId();
const nameErrorId = useId();
const contactErrorId = useId();
const emailErrorId = useId();
const formEl = ref(null);
const track = useTrackEvent();

// Emits `submitted` so a parent modal can close itself on success.
const emit = defineEmits(["submitted"]);

const form = reactive({
  name: "",
  contact: "",
  email: "",
  subject: "",
  message: "",
  consent: false,
});

const touched = reactive({
  name: false,
  contact: false,
  email: false,
  consent: false,
});

const status = ref("idle"); // idle | sending | success | error
const errorMsg = ref("");

const errors = computed(() => contactFormErrors(form));
const isInvalid = computed(() => Object.values(errors.value).some(Boolean));

const handleSubmit = async () => {
  if (status.value === "sending") return;
  touched.name = true;
  touched.contact = true;
  touched.email = true;
  touched.consent = true;
  if (isInvalid.value) {
    await nextTick();
    formEl.value?.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }

  status.value = "sending";
  errorMsg.value = "";

  try {
    await api.post("feedback", {
      name: form.name.trim(),
      contact: form.contact.trim(),
      email: form.email.trim(),
      subject: props.subject || form.subject.trim(),
      message: form.message.trim(),
    });
    status.value = "success";
    track("form_submit");
    emit("submitted");
  } catch {
    status.value = "error";
    errorMsg.value = t("contact.error");
  }
};

const reset = () => {
  form.name = "";
  form.contact = "";
  form.email = "";
  form.subject = "";
  form.message = "";
  form.consent = false;
  touched.name = false;
  touched.contact = false;
  touched.email = false;
  touched.consent = false;
  status.value = "idle";
  errorMsg.value = "";
};

defineExpose({ reset });
</script>

<template>
  <div class="cform">
    <!-- Success state replaces the form -->
    <div v-if="status === 'success'" class="cform__success" role="status">
      <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true">
        <path
          d="M20 6L9 17l-5-5"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <p>{{ successText || t("contact.success") }}</p>
    </div>

    <form v-else ref="formEl" class="cform__form" novalidate :aria-busy="status === 'sending'" @submit.prevent="handleSubmit">
      <div class="cform__row">
        <label class="cform__field">
          <span class="cform__label">{{ t("contact.name") }} <span aria-hidden="true">*</span></span>
          <input
            v-model="form.name"
            type="text"
            class="cform__input"
            :class="{ 'is-invalid': touched.name && errors.name }"
            :placeholder="t('contact.namePlaceholder')"
            autocomplete="name"
            :maxlength="FEEDBACK_LIMITS.name"
            required
            :aria-invalid="touched.name && errors.name ? 'true' : undefined"
            :aria-describedby="touched.name && errors.name ? nameErrorId : undefined"
          />
          <span v-if="touched.name && errors.name" :id="nameErrorId" class="cform__field-error" role="alert">{{ t('contact.nameRequired') }}</span>
        </label>

        <label class="cform__field">
          <span class="cform__label">{{ t("contact.contact") }} <span aria-hidden="true">*</span></span>
          <input
            v-model="form.contact"
            type="text"
            class="cform__input"
            :class="{ 'is-invalid': touched.contact && errors.contact }"
            :placeholder="t('contact.contactPlaceholder')"
            autocomplete="tel"
            :maxlength="FEEDBACK_LIMITS.contact"
            :aria-invalid="touched.contact && errors.contact ? 'true' : undefined"
            :aria-describedby="touched.contact && errors.contact ? contactErrorId : undefined"
          />
          <span v-if="touched.contact && errors.contact" :id="contactErrorId" class="cform__field-error" role="alert">{{ t('contact.contactRequired') }}</span>
        </label>
      </div>

      <div v-if="!compact" class="cform__row">
        <label class="cform__field">
          <span class="cform__label">{{ t("contact.email") }} · {{ t('contact.optional') }}</span>
          <input
            v-model="form.email"
            type="email"
            class="cform__input"
            :class="{ 'is-invalid': touched.email && errors.email }"
            :placeholder="t('contact.emailPlaceholder')"
            autocomplete="email"
            :maxlength="FEEDBACK_LIMITS.email"
            :aria-invalid="touched.email && errors.email ? 'true' : undefined"
            :aria-describedby="touched.email && errors.email ? emailErrorId : undefined"
          />
          <span v-if="touched.email && errors.email" :id="emailErrorId" class="cform__field-error" role="alert">{{ t('contact.emailInvalid') }}</span>
        </label>

        <label class="cform__field">
          <span class="cform__label">{{ t("contact.subject") }} · {{ t('contact.optional') }}</span>
          <input
            v-model="form.subject"
            type="text"
            class="cform__input"
            :placeholder="t('contact.subjectPlaceholder')"
            :maxlength="FEEDBACK_LIMITS.subject"
          />
        </label>
      </div>

      <label class="cform__field">
        <span class="cform__label">{{ messageLabel || t("contact.message") }} · {{ t('contact.optional') }}</span>
        <textarea
          v-model="form.message"
          rows="3"
          class="cform__input cform__textarea"
          :placeholder="messagePlaceholder || t('contact.messagePlaceholder')"
          :maxlength="FEEDBACK_LIMITS.message"
        />
      </label>

      <div class="cform__consent">
        <label class="cform__consent-label">
          <input
            v-model="form.consent"
            type="checkbox"
            class="cform__consent-input"
            :class="{ 'is-invalid': touched.consent && errors.consent }"
            required
            aria-required="true"
            :aria-invalid="
              touched.consent && errors.consent ? 'true' : undefined
            "
            :aria-describedby="
              touched.consent && errors.consent
                ? consentErrorId
                : undefined
            "
          />
          <span class="cform__consent-box" aria-hidden="true" />
          <i18n-t
            keypath="contact.consent"
            tag="span"
            class="cform__consent-text"
            scope="global"
          >
            <template #privacy>
              <NuxtLink
                :to="localePath('/privacy')"
                class="cform__consent-link"
                target="_blank"
                rel="noopener"
                @click.stop
              >
                {{ t("contact.consentPolicy") }}
              </NuxtLink>
            </template>
          </i18n-t>
        </label>
        <p
          v-if="touched.consent && errors.consent"
          :id="consentErrorId"
          class="cform__consent-error"
        >
          {{ t("contact.consentRequired") }}
        </p>
      </div>

      <p v-if="status === 'error'" class="cform__error" role="alert">
        {{ errorMsg }}
      </p>

      <button
        type="submit"
        class="cform__submit"
        :disabled="status === 'sending'"
      >
        {{ status === "sending" ? t("contact.sending") : (submitLabel || t("contact.submit")) }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.cform__form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.cform__row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.25rem;
}

@media (max-width: 560px) {
  .cform__row {
    grid-template-columns: 1fr;
  }
}

.cform__field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.cform__label {
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: rgba(var(--c-ink-rgb), calc(0.7 + 0.3 * var(--c-text-lift)));
}

.cform__input {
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

.cform__input::placeholder {
  color: var(--c-ink-2);
}

.cform__input:focus {
  outline: none;
  border-color: rgba(var(--c-accent-rgb), calc(0.55 * var(--c-line-k)));
  background: rgba(var(--c-ink-rgb), 0.08);
}

/* Keyboard focus gets a ring: the border tint alone is lost in forced colours. */
.cform__input:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 2px;
}

.cform__input.is-invalid {
  border-color: rgba(var(--c-danger-rgb), 0.6);
}

.cform__textarea {
  resize: vertical;
  min-height: 96px;
}

.cform__field-error {
  color: var(--c-danger);
  font-size: 0.875rem;
  line-height: 1.5;
}

.cform__consent {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.cform__consent-label {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  min-height: 44px;
  padding: 0.5rem 0;
  cursor: pointer;
}

.cform__consent-input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.cform__consent-box {
  position: relative;
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  margin-top: 0.05rem;
  background: rgba(var(--c-ink-rgb), 0.05);
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.3 * var(--c-line-k)));
  border-radius: 0.3rem;
  transition: border-color 0.2s ease, background 0.2s ease,
    box-shadow 0.2s ease;
}

.cform__consent-box::after {
  position: absolute;
  top: 2px;
  left: 6px;
  width: 5px;
  height: 10px;
  content: "";
  border: solid var(--c-on-fill);
  border-width: 0 2px 2px 0;
  opacity: 0;
  transform: rotate(45deg);
}

.cform__consent-input:checked + .cform__consent-box {
  background: var(--c-accent);
  border-color: var(--c-accent);
}

.cform__consent-input:checked + .cform__consent-box::after {
  opacity: 1;
}

.cform__consent-input:focus-visible + .cform__consent-box {
  border-color: rgba(var(--c-accent-rgb), calc(0.55 * var(--c-line-k)));
  box-shadow: 0 0 0 3px rgba(var(--c-accent-rgb), 0.22);
}

.cform__consent-input.is-invalid + .cform__consent-box {
  border-color: rgba(var(--c-danger-rgb), 0.6);
}

.cform__consent-text {
  font-size: 0.875rem;
  line-height: 1.5;
  color: rgba(var(--c-ink-rgb), calc(0.7 + 0.3 * var(--c-text-lift)));
}

.cform__consent-link {
  color: var(--c-accent);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.cform__consent-link:focus-visible {
  outline: 2px solid rgba(var(--c-accent-rgb), calc(0.55 * var(--c-line-k)));
  outline-offset: 2px;
}

.cform__consent-error {
  margin: 0 0 0 2rem;
  font-size: 0.8125rem;
  color: var(--c-danger);
}

.cform__error {
  margin: 0;
  font-size: 0.875rem;
  color: var(--c-danger);
}

.cform__submit {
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

.cform__submit:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 4px;
}

.cform__submit:hover:not(:disabled) {
  transform: translateY(-2px);
  background: var(--c-fill-hover);
  box-shadow: 0 10px 26px rgba(var(--c-shadow-rgb), calc(0.28 * var(--c-shadow-k)));
}

.cform__submit:disabled {
  opacity: 0.6;
  cursor: progress;
}

.cform__success {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  padding: 2rem 1rem;
  text-align: center;
  color: var(--c-accent);
}

.cform__success p {
  margin: 0;
  font-size: 1.0625rem;
  color: var(--c-ink);
}
</style>
