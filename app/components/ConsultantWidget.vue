<script setup>
import { computed, ref, nextTick, watch, onMounted, onBeforeUnmount } from "vue";
import { buildConsultantContext, estimateAnalyticsParams } from "../utils/estimate.js";
import { shouldShowConsultantInvite } from "../utils/consultantInvite.ts";

const { t, locale } = useI18n();
const { isOpen: contactOpen, open: openContact } = useContactModal();
const { isOpen, suggestedService, startEstimate, estimateRequests, estimateStarted } = useConsultant();
const route = useRoute();
const localePath = useLocalePath();
const track = useTrackEvent();
const config = useRuntimeConfig();
const cookieBannerVisible = useState("cookie-banner-visible", () => false);
const cookieBannerHeight = useState("cookie-banner-height", () => 0);

const apiUrl = `${config.public.apiUrl}consultant/chat`;
const widgetKey = config.public.consultantKey;

const INPUT_MAX_HEIGHT_PX = 96;
const STORAGE_KEY = "consultant_state";
const TTL_MS = 24 * 60 * 60 * 1000; // 24h

// Persist { session_id, messages, ts } for 24h. Expired or malformed state is discarded.
const loadState = () => {
  if (!import.meta.client) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed.ts !== "number" || Date.now() - parsed.ts > TTL_MS) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
};

const saveState = () => {
  if (!import.meta.client) return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        session_id: sessionId.value,
        // Don't persist the transient "typing" placeholder or error bubbles:
        // a restored error would look like a fresh outage on the next visit.
        messages: messages.value.filter((m) => m.role !== "typing" && m.role !== "error"),
        ts: Date.now(),
      })
    );
  } catch {
    /* storage full / disabled — non-fatal */
  }
};

const persisted = loadState();

const toggleEl = ref(null);
const greeting = ref(0);
const invitation = ref(false);
const INVITATION_KEY = "consultant_invitation_seen";
let invitationTimer;
let hideTimer;
const dismissInvitation = () => {
  invitation.value = false;
  clearTimeout(invitationTimer);
  clearTimeout(hideTimer);
};
onMounted(() => {
  // The lazy widget may mount after a page has already opened it.
  if (isOpen.value) nextTick(() => inputEl.value?.focus());
  try { if (sessionStorage.getItem(INVITATION_KEY)) return; } catch { /* optional storage */ }
  invitationTimer = setTimeout(() => {
    if (isOpen.value || contactOpen.value || document.hidden) return;
    const focused = document.activeElement;
    // Not "seen" when skipped: the next page may still show it.
    if (!shouldShowConsultantInvite({
      path: route.path,
      focusedTag: focused?.tagName,
      focusedEditable: focused?.isContentEditable,
    })) return;
    invitation.value = true;
    try { sessionStorage.setItem(INVITATION_KEY, "1"); } catch { /* optional storage */ }
    hideTimer = setTimeout(dismissInvitation, 8000);
  }, 3000);
});
onBeforeUnmount(dismissInvitation);
watch(contactOpen, (open) => { if (open) dismissInvitation(); });
const input = ref("");
const loading = ref(false);
const messages = ref((persisted?.messages ?? []).filter((m) => m?.role !== "error"));
const hasConversation = computed(() => messages.value.some((msg) => msg.role === "user"));
const messagesEl = ref(null);
const inputEl = ref(null);
const sessionId = ref(persisted?.session_id ?? null);
if (messages.value.some((msg) => msg.estimate || (msg.role === "user" &&
  ["ru", "uz", "en"].some((lang) => msg.content === t("consultant.estimate.starter", {}, { locale: lang }))))) {
  estimateStarted.value = true;
}
// Assistant replies received while the panel was closed. Cleared on open.
const unread = ref(0);

// Persist on every message change (skip the typing placeholder via saveState filter).
watch(
  messages,
  () => saveState(),
  { deep: true }
);

watch(sessionId, () => saveState());

// Opening the panel: focus the input, clear unread badge; Escape closes from anywhere inside.
watch(isOpen, (open) => {
  if (open) {
    dismissInvitation();
    unread.value = 0;
    nextTick(() => inputEl.value?.focus());
  } else if (!contactOpen.value) {
    nextTick(() => toggleEl.value?.focus());
  }
});

const onEscape = () => {
  isOpen.value = false;
};

const scrollBottom = () =>
  nextTick(() =>
    messagesEl.value?.scrollTo({
      top: messagesEl.value.scrollHeight,
      behavior: "smooth",
    })
  );

// Textarea grows with content up to a cap, then scrolls.
const autoGrow = () => {
  const el = inputEl.value;
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${Math.min(el.scrollHeight, INPUT_MAX_HEIGHT_PX)}px`;
};

const contextForRoute = () => buildConsultantContext({
  routeName: route.name, path: route.path, query: route.query,
  origin: import.meta.client ? window.location.origin : undefined,
  suggestedService: suggestedService.value,
});

const send = async (text, request) => {
  const message = (typeof text === "string" ? text : input.value).trim();
  if (!message || message.length > 2000 || loading.value) return;

  if (typeof text !== "string") input.value = "";
  nextTick(autoGrow);
  loading.value = true;
  messages.value = [...messages.value, { role: "user", content: message }];
  messages.value = [...messages.value, { role: "typing" }];
  await scrollBottom();

  const body = { message, locale: request?.locale ?? locale.value, context: request?.context ?? contextForRoute() };
  const analyticsExtras = { locale: body.locale, ...body.context };
  if (sessionId.value) body.session_id = sessionId.value;

  try {
    const data = await $fetch(apiUrl, {
      method: "POST",
      headers: { "X-Widget-Key": widgetKey },
      body,
    });

    const previousEstimates = messages.value.filter((msg) => msg.estimate).length;
    messages.value = messages.value.slice(0, -1);
    sessionId.value = data.session_id;
    messages.value = [
      ...messages.value,
      { role: "assistant", content: data.reply, estimate: data.estimate ?? null },
    ];
    if (data.estimate) {
      estimateStarted.value = true;
      const params = estimateAnalyticsParams(data.estimate, analyticsExtras);
      track("consultant_estimate_shown", params);
      if (previousEstimates) track("consultant_estimate_recalculated", params);
      if (data.estimate.manual_review) track("consultant_estimate_manual_review", params);
    }
    // Reply arrived after the user closed the panel → count as unread.
    if (!isOpen.value) unread.value += 1;
  } catch (err) {
    messages.value = messages.value.slice(0, -1);
    const errMsg = err?.data?.error ?? t("consultant.error");
    messages.value = [...messages.value, { role: "error", content: errMsg }];
    if (estimateStarted.value) {
      const lastEstimate = [...messages.value].reverse().find((msg) => msg.estimate)?.estimate;
      track("consultant_estimate_error", estimateAnalyticsParams(lastEstimate, analyticsExtras));
    }
  } finally {
    loading.value = false;
    await scrollBottom();
  }
};

watch([() => estimateRequests.value.length, loading], () => {
  if (loading.value || !estimateRequests.value.length) return;
  const request = estimateRequests.value.shift();
  send(request.message, request);
}, { immediate: true });

const estimateMessage = (key) => {
  estimateStarted.value = true;
  send(t(`consultant.estimate.${key}`));
};

const markEstimateSent = (estimateId) => {
  for (const msg of messages.value) {
    if (msg.estimate?.estimate_id === estimateId) msg.sent = true;
  }
};

const newSession = () => {
  if (loading.value) return;
  sessionId.value = null;
  messages.value = [];
  estimateStarted.value = false;
  estimateRequests.value = [];
  unread.value = 0;
  if (import.meta.client) localStorage.removeItem(STORAGE_KEY);
};
</script>

<template>
  <div
    v-show="!contactOpen && (!/\/pricing(?:-preview)?\/?$/.test(route.path) || isOpen)"
    class="consultant"
    @keydown.esc="onEscape"
    :class="{
      'cookie-banner-visible':
        cookieBannerVisible && cookieBannerHeight > 0 && !isOpen,
    }"
    :style="{ '--cookie-banner-h': `${cookieBannerHeight}px` }"
  >
    <Transition name="consultant-backdrop">
      <div
        v-if="isOpen"
        class="consultant__backdrop"
        aria-hidden="true"
        @click="isOpen = false"
      />
    </Transition>
    <Transition name="consultant-panel">
      <div
        v-show="isOpen"
        id="consultant-panel"
        class="consultant__panel"
        :class="{ 'consultant__panel--conversation': hasConversation }"
        role="dialog"
        :aria-label="t('consultant.title')"
        @keydown.esc="onEscape"
        @transitionend.self="($event.propertyName === 'height') && scrollBottom()"
      >
        <!-- Header -->
        <div class="consultant__header">
          <div class="consultant__status">
            <span class="consultant__dot" aria-hidden="true" />
            <span class="consultant__title">{{ t("consultant.title") }}</span>
          </div>
          <div class="consultant__actions">
            <button
              class="consultant__icon-btn"
              :disabled="loading"
              :title="t('consultant.new_session')"
              :aria-label="t('consultant.new_session')"
              @click="newSession"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path
                  d="M3 12a9 9 0 1 1 3 6.7M3 22v-6h6"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </button>
            <button
              class="consultant__icon-btn"
              :aria-label="t('consultant.close')"
              @click="isOpen = false"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        <!-- Messages -->
        <div
          ref="messagesEl"
          class="consultant__messages"
          aria-live="polite"
        >
          <p v-if="!messages.length" class="consultant__empty">
            {{ t("consultant.empty") }}
          </p>
          <button v-if="!messages.length" type="button" class="consultant__fallback" @click="startEstimate()">
            {{ t("consultant.estimate.starter") }}
          </button>
          <template v-for="(msg, i) in messages" :key="i">
            <div
              v-if="msg.role === 'typing'"
              class="consultant__msg consultant__msg--typing"
              :aria-label="t('consultant.typing')"
            >
              <span class="consultant__typing-dot" aria-hidden="true" />
              <span class="consultant__typing-dot" aria-hidden="true" />
              <span class="consultant__typing-dot" aria-hidden="true" />
            </div>
            <div
              v-else
              class="consultant__msg"
              :class="{
                'consultant__msg--user': msg.role === 'user',
                'consultant__msg--error': msg.role === 'error',
              }"
            >
              {{ msg.content }}
              <div v-if="msg.role === 'error'" class="consultant__fallbacks">
                <button type="button" class="consultant__fallback" @click="openContact">{{ t("consultant.estimate.contactFallback") }}</button>
                <NuxtLink class="consultant__fallback" :to="localePath('/pricing')">{{ t("consultant.estimate.pricingFallback") }}</NuxtLink>
              </div>
            </div>
            <ConsultantEstimateCard
              v-if="msg.role === 'assistant' && msg.estimate"
              :estimate="msg.estimate"
              :session-id="sessionId"
              :sent="Boolean(msg.sent)"
              :busy="loading"
              @sent="markEstimateSent(msg.estimate.estimate_id)"
              @change="estimateMessage('changeMessage')"
              @restart="estimateMessage('restartMessage')"
            />
          </template>
        </div>

        <!-- Input -->
        <div class="consultant__composer">
          <textarea
            ref="inputEl"
            v-model="input"
            rows="1"
            maxlength="2000"
            :aria-label="t('consultant.placeholder')"
            class="consultant__input"
            :placeholder="t('consultant.placeholder')"
            @input="autoGrow"
            @keydown.enter.exact.prevent="send"
          />
          <button
            class="consultant__send"
            :disabled="loading || !input.trim() || input.trim().length > 2000"
            :aria-label="t('consultant.send')"
            @click="send"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path
                d="M5 12h14M13 6l6 6-6 6"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </Transition>

    <div v-if="invitation && !isOpen" class="consultant__invitation">
      <button class="consultant__invite-text" @click="isOpen = true">{{ t('consultant.invitation') }}</button>
      <button class="consultant__invite-dismiss" :aria-label="t('consultant.dismiss_invitation')" @click="dismissInvitation">×</button>
    </div>
    <button
      ref="toggleEl"
      class="consultant__toggle"
      :class="{ 'is-open': isOpen }"
      :aria-label="isOpen ? t('consultant.close') : t('consultant.open')"
      :aria-expanded="isOpen"
      aria-controls="consultant-panel"
      @click="isOpen = !isOpen"
      @mouseenter="greeting++"
      @focus="greeting++"
    >
      <span v-if="!isOpen && unread > 0" class="consultant__badge" :aria-label="t('consultant.unread', { count: unread })">{{ unread > 99 ? "99+" : unread }}</span>
      <ConsultantMascot v-show="!isOpen" :active="!isOpen && !contactOpen" :greeting="greeting" />
      <svg v-if="isOpen" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          d="M6 6l12 12M18 6L6 18"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.consultant {
  /* Brand accent — teal. Dark ink on accent keeps AA contrast (6.8:1). */
  --consultant-accent: #1aab9a;
  --consultant-accent-hi: #27c8b4;
  --consultant-accent-lo: #12897b;
  --consultant-accent-rgb: 26, 171, 154;
  --consultant-ink: #04231f;

  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.consultant__backdrop {
  position: fixed;
  inset: 0;
  z-index: -1;
  background: rgba(var(--lt-scrim-rgb, 8, 12, 30), 0.18);
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
}

.consultant-backdrop-enter-active,
.consultant-backdrop-leave-active {
  transition: opacity 0.2s ease;
}

.consultant-backdrop-enter-from,
.consultant-backdrop-leave-to {
  opacity: 0;
}

/* ── Panel ── */
.consultant__panel {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  width: min(360px, calc(100vw - 3rem));
  /* Never taller than the viewport minus toggle + margins */
  height: min(480px, calc(100dvh - 8rem));
  margin-bottom: 0.75rem;
  border-radius: 1.25rem;
  background: rgba(var(--lt-panel-rgb, 8, 12, 30), calc(0.92 + var(--c-card-boost)));
  border: 1px solid rgba(var(--consultant-accent-rgb), 0.16);
  backdrop-filter: blur(18px) saturate(160%);
  -webkit-backdrop-filter: blur(18px) saturate(160%);
  box-shadow: 0 24px 60px rgba(var(--c-shadow-rgb), calc(0.55 * var(--c-shadow-k)));
  color: var(--c-ink);
  transition: width 0.25s ease, height 0.25s ease;
}

.consultant__panel--conversation {
  width: min(460px, calc(100vw - 3rem));
  height: min(620px, calc(100dvh - 8rem));
}

.consultant-panel-enter-active {
  transition: opacity 0.2s ease-out, transform 0.2s ease-out;
}
.consultant-panel-leave-active {
  transition: opacity 0.15s ease-in, transform 0.15s ease-in;
}
.consultant-panel-enter-from,
.consultant-panel-leave-to {
  opacity: 0;
  transform: scale(0.95) translateY(8px);
}

/* ── Header ── */
.consultant__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  padding: 0.625rem 0.75rem 0.625rem 1rem;
  border-bottom: 1px solid rgba(var(--consultant-accent-rgb), 0.12);
}

.consultant__status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.consultant__dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--consultant-accent);
  animation: consultant-pulse 2s ease infinite;
}

@keyframes consultant-pulse {
  50% {
    opacity: 0.4;
  }
}

.consultant__title {
  font-size: 0.875rem;
  font-weight: 600;
}

.consultant__actions {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.consultant__icon-btn {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border: none;
  border-radius: 0.625rem;
  background: none;
  color: rgba(var(--c-ink-rgb), calc(0.5 + 0.5 * var(--c-text-lift)));
  cursor: pointer;
  transition: color 0.2s ease, background 0.2s ease;
}

.consultant__icon-btn:hover {
  color: var(--c-strong);
  background: rgba(var(--c-fg-rgb), 0.07);
}

.consultant__icon-btn:focus-visible {
  outline: 2px solid var(--consultant-accent-hi);
  outline-offset: 1px;
}

/* ── Messages ── */
.consultant__messages {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  gap: 0.75rem;
  overflow-y: auto;
  padding: 1rem;
}

.consultant__empty {
  margin: 2.5rem 0 0;
  font-size: 0.875rem;
  text-align: center;
  color: rgba(var(--c-ink-rgb), calc(0.45 + 0.55 * var(--c-text-lift)));
}

.consultant__msg {
  align-self: flex-start;
  max-width: 82%;
  padding: 0.625rem 1rem;
  border-radius: 1rem;
  border-bottom-left-radius: 0.25rem;
  font-size: 0.875rem;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
  background: rgba(var(--c-fg-rgb), 0.07);
  color: var(--c-ink);
  animation: consultant-msg-in 0.25s ease-out;
}

@keyframes consultant-msg-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.consultant__msg--user {
  align-self: flex-end;
  border-radius: 1rem;
  border-bottom-right-radius: 0.25rem;
  background: var(--consultant-accent);
  color: var(--consultant-ink);
}

.consultant__msg--error {
  background: rgba(220, 76, 76, 0.14);
  color: var(--lt-danger, #f2a3a3);
}

.consultant__fallbacks { display: grid; gap: .5rem; margin-top: .75rem; white-space: normal; }
.consultant__fallback {
  padding: .625rem .75rem;
  border: 1px solid rgba(var(--consultant-accent-rgb), .5);
  border-radius: .75rem;
  background: transparent;
  color: var(--c-ink);
  font: inherit;
  font-size: .8125rem;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}
.consultant__fallback:hover { background: rgba(var(--consultant-accent-rgb), .12); }
.consultant__fallback:focus-visible { outline: 2px solid var(--consultant-accent-hi); outline-offset: 2px; }
.consultant__icon-btn:disabled { opacity: .4; cursor: not-allowed; }

/* ── Typing indicator ── */
.consultant__msg--typing {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.8rem 1rem;
}

.consultant__typing-dot {
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 50%;
  background: rgba(var(--c-ink-rgb), 0.6);
  animation: consultant-typing 1.2s ease-in-out infinite;
}

.consultant__typing-dot:nth-child(2) {
  animation-delay: 0.15s;
}

.consultant__typing-dot:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes consultant-typing {
  0%,
  60%,
  100% {
    opacity: 0.35;
    transform: translateY(0);
  }
  30% {
    opacity: 1;
    transform: translateY(-3px);
  }
}

/* ── Composer ── */
.consultant__composer {
  display: flex;
  align-items: flex-end;
  gap: 0.5rem;
  flex-shrink: 0;
  padding: 0.75rem;
  border-top: 1px solid rgba(var(--consultant-accent-rgb), 0.12);
}

.consultant__input {
  flex: 1;
  max-height: 6rem;
  resize: none;
  padding: 0.5rem 0.75rem;
  border-radius: 0.75rem;
  border: 1px solid rgba(var(--consultant-accent-rgb), 0.18);
  background: rgba(var(--c-fg-rgb), 0.05);
  font-size: 0.875rem;
  font-family: inherit;
  line-height: 1.55;
  color: var(--c-ink);
  outline: none;
  transition: border-color 0.2s ease;
}

.consultant__input::placeholder {
  color: rgba(var(--c-ink-rgb), calc(0.4 + 0.6 * var(--c-text-lift)));
}

.consultant__input:focus {
  border-color: rgba(var(--consultant-accent-rgb), 0.5);
}

.consultant__send {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 2.25rem;
  height: 2.25rem;
  border: none;
  border-radius: 0.75rem;
  background: linear-gradient(
    140deg,
    var(--consultant-accent-hi),
    var(--consultant-accent-lo)
  );
  color: var(--consultant-ink);
  box-shadow: 0 4px 14px rgba(var(--consultant-accent-rgb), 0.35);
  cursor: pointer;
  transition: filter 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
}

.consultant__send:hover:not(:disabled) {
  filter: brightness(1.12);
  box-shadow: 0 6px 18px rgba(var(--consultant-accent-rgb), 0.5);
}

.consultant__send:focus-visible {
  outline: 2px solid var(--consultant-accent-hi);
  outline-offset: 2px;
}

.consultant__send:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* ── Toggle ── */
.consultant__toggle {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  border: none;
  border-radius: 50%;
  background: linear-gradient(
    140deg,
    var(--consultant-accent-hi),
    var(--consultant-accent-lo)
  );
  color: var(--consultant-ink);
  box-shadow: 0 12px 32px rgba(var(--c-shadow-rgb), calc(0.45 * var(--c-shadow-k))),
    0 6px 20px rgba(var(--consultant-accent-rgb), 0.4);
  cursor: pointer;
  transition: filter 0.3s ease, transform 0.3s ease, box-shadow 0.3s ease;
}

.consultant__toggle:not(.is-open) {
  width: 120px;
  height: 140px;
  padding: 0;
  border-radius: 24px;
  background: transparent;
  box-shadow: none;
}
.consultant__invitation {
  position: absolute;
  bottom: 148px;
  right: 0;
  display: flex;
  width: min(260px, calc(100vw - 48px));
  border: 1px solid rgba(var(--consultant-accent-rgb), .35);
  border-radius: 18px 18px 4px 18px;
  background: #f4faf9;
  color: var(--consultant-ink);
  box-shadow: 0 8px 28px #0002;
}
.consultant__invite-text, .consultant__invite-dismiss {
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.consultant__invite-text { padding: 14px 0 14px 16px; text-align: left; font-size: 14px; line-height: 1.5; }
.consultant__invite-dismiss { align-self: flex-start; min-width: 44px; min-height: 44px; font-size: 23px; }
.consultant__invitation button:focus-visible { outline: 2px solid var(--consultant-accent-lo); outline-offset: 2px; border-radius: 12px; }

.consultant__toggle:focus-visible {
  outline: 2px solid var(--consultant-accent-hi);
  outline-offset: 3px;
}

/* ── Unread badge ── */
.consultant__badge {
  position: absolute;
  top: -0.15rem;
  right: -0.15rem;
  min-width: 1.25rem;
  height: 1.25rem;
  padding: 0 0.35rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.625rem;
  background: #ff4d4f;
  color: var(--lt-on-fill, var(--c-strong));
  font-size: 0.7rem;
  font-weight: 700;
  line-height: 1;
  box-shadow: 0 2px 8px rgba(var(--c-shadow-rgb), calc(0.4 * var(--c-shadow-k)));
  border: 2px solid var(--lt-surface, #08152f);
  z-index: 2;
  animation: consultant-badge-pop 0.3s ease-out;
}

@keyframes consultant-badge-pop {
  from {
    transform: scale(0);
  }
  to {
    transform: scale(1);
  }
}

@media (max-width: 639px) {
  /* Smaller mascot, closer to the corner: at 88x104 it covered body text. */
  .consultant { bottom: 0.75rem; right: 0.5rem; }
  .consultant__toggle:not(.is-open) { width: 64px; height: 76px; }
  .consultant__invitation { bottom: 84px; }
  .consultant {
    transition: bottom 0.2s ease;
  }

  .consultant.cookie-banner-visible {
    bottom: calc(var(--cookie-banner-h) + 12px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .consultant__dot,
  .consultant__msg,
  .consultant__typing-dot,
  .consultant__badge {
    animation: none;
  }
  .consultant,
  .consultant__panel,
  .consultant__toggle,
  .consultant-backdrop-enter-active,
  .consultant-backdrop-leave-active,
  .consultant-panel-enter-active,
  .consultant-panel-leave-active {
    transition: none;
  }
  .consultant__toggle:not(.is-open),
  .consultant__toggle:not(.is-open)::after {
    animation: none;
  }
  .consultant__toggle:hover {
    transform: none;
  }
}
</style>
