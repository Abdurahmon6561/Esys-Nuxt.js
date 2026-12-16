<script setup>
import { ref, reactive, onBeforeUnmount, onMounted, nextTick, watch } from "vue";
import {
  CONSENT_EVENT,
  clearTrackerCookies,
  downgradedCategories,
  readStoredConsent,
  writeConsent,
} from "../utils/cookieConsent.js";
import { legalDocPath } from "../utils/legalDocs.js";

const { t, locale } = useI18n();
const localePath = useLocalePath();
const { isOpen: contactOpen } = useContactModal();
const { isOpen: consultantOpen } = useConsultant();

const estimateVisible = useState('pricing-estimate-visible', () => false);

const visible = useState("cookie-banner-visible", () => false);
// Set by the footer "Cookie settings" link to reopen the banner.
const reopen = useState("cookie-banner-open", () => false);
const bannerHeight = useState("cookie-banner-height", () => 0);
const bannerEl = ref(null);
const customizing = ref(false);
const choice = reactive({ analytics: false, marketing: false });
let resizeObserver;

const cookiesPath = () => legalDocPath(locale.value, "cookies");

const measureBanner = () => {
  bannerHeight.value = bannerEl.value?.getBoundingClientRect().height ?? 0;
};

const observe = async () => {
  await nextTick();
  resizeObserver?.disconnect();
  measureBanner();
  if (!customizing.value) bannerEl.value?.focus({ preventScroll: true });
  if (typeof ResizeObserver !== "undefined" && bannerEl.value) {
    resizeObserver = new ResizeObserver(measureBanner);
    resizeObserver.observe(bannerEl.value);
  }
};

const openBanner = () => {
  const stored = readStoredConsent();
  choice.analytics = stored?.analytics === true;
  choice.marketing = stored?.marketing === true;
  customizing.value = false;
  visible.value = true;
};

onMounted(() => {
  if (!readStoredConsent()) visible.value = true;
});

watch(reopen, (value) => {
  if (!value) return;
  reopen.value = false;
  openBanner();
});

watch(visible, (isVisible) => {
  if (isVisible) observe();
  else {
    resizeObserver?.disconnect();
    bannerHeight.value = 0;
  }
});

watch(customizing, observe);

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  bannerHeight.value = 0;
});

const trackerLoaded = () =>
  !!document.querySelector(
    'script[src*="mc.yandex.ru/metrika/tag.js"], script[src*="googletagmanager.com/gtag/js"]',
  );

const decide = (value) => {
  const previous = readStoredConsent();
  let consent = { v: 2, ...value, ts: "" };
  try {
    consent = writeConsent(localStorage, value);
  } catch {
    /* storage unavailable - the choice applies to this session only */
  }
  // Plugins (Metrika, gtag) gate on this event.
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: consent }));
  // Withdrawal: expire tracker cookies; a loaded tag cannot be unloaded, so reload.
  const withdrawn = downgradedCategories(previous, consent);
  if (withdrawn.length) {
    clearTrackerCookies(withdrawn, document, location.hostname);
    if (trackerLoaded()) {
      location.reload();
      return;
    }
  }
  visible.value = false;
  customizing.value = false;
};

const acceptAll = () => decide({ analytics: true, marketing: true });
const necessaryOnly = () => decide({ analytics: false, marketing: false });
const saveChoice = () =>
  decide({ analytics: choice.analytics, marketing: choice.marketing });
const showCustomize = () => {
  customizing.value = true;
};
</script>

<template>
  <Transition name="cookie">
    <div
      v-if="visible"
      v-show="!contactOpen && !consultantOpen && !estimateVisible"
      ref="bannerEl"
      class="cookie"
      :class="{ 'cookie--panel': customizing }"
      role="dialog"
      :aria-label="t('cookie.ariaLabel')"
      tabindex="-1"
    >
      <div v-if="!customizing" class="cookie__main">
        <i18n-t keypath="cookie.text" tag="p" class="cookie__text cookie__text--full" scope="global">
          <template #privacy>
            <NuxtLink :to="localePath('/privacy')" class="cookie__link">
              {{ t("cookie.privacy") }}
            </NuxtLink>
          </template>
          <template #cookies>
            <NuxtLink :to="cookiesPath()" class="cookie__link">
              {{ t("cookie.cookies") }}
            </NuxtLink>
          </template>
        </i18n-t>

        <!-- Mobile variant: shorter copy, so the bar stays compact while
             both links stay visible and tappable. -->
        <i18n-t keypath="cookie.textShort" tag="p" class="cookie__text cookie__text--short" scope="global">
          <template #privacy>
            <NuxtLink :to="localePath('/privacy')" class="cookie__link">
              {{ t("cookie.privacy") }}
            </NuxtLink>
          </template>
          <template #cookies>
            <NuxtLink :to="cookiesPath()" class="cookie__link">
              {{ t("cookie.cookies") }}
            </NuxtLink>
          </template>
        </i18n-t>

        <div class="cookie__actions">
          <button type="button" class="cookie__btn cookie__btn--accept" @click="acceptAll">
            {{ t("cookie.acceptAll") }}
          </button>
          <button type="button" class="cookie__btn cookie__btn--outline" @click="necessaryOnly">
            {{ t("cookie.necessaryOnly") }}
          </button>
          <button type="button" class="cookie__btn cookie__btn--ghost" @click="showCustomize">
            {{ t("cookie.customize") }}
          </button>
        </div>
      </div>

      <div v-else class="cookie__panel">
        <ul class="cookie__list">
          <li class="cookie__item">
            <div class="cookie__item-text">
              <strong>{{ t("cookie.necessaryTitle") }}</strong>
              <span>{{ t("cookie.necessaryDesc") }}</span>
            </div>
            <input type="checkbox" class="cookie__switch" role="switch" checked disabled
              :aria-label="t('cookie.necessaryTitle')" />
          </li>
          <li class="cookie__item">
            <label class="cookie__item-text" for="cookie-analytics">
              <strong>{{ t("cookie.analyticsTitle") }}</strong>
              <span>{{ t("cookie.analyticsDesc") }}</span>
            </label>
            <input id="cookie-analytics" v-model="choice.analytics" type="checkbox"
              class="cookie__switch" role="switch" />
          </li>
          <li class="cookie__item">
            <label class="cookie__item-text" for="cookie-marketing">
              <strong>{{ t("cookie.marketingTitle") }}</strong>
              <span>{{ t("cookie.marketingDesc") }}</span>
            </label>
            <input id="cookie-marketing" v-model="choice.marketing" type="checkbox"
              class="cookie__switch" role="switch" />
          </li>
        </ul>
        <div class="cookie__actions">
          <button type="button" class="cookie__btn cookie__btn--accept" @click="saveChoice">
            {{ t("cookie.save") }}
          </button>
          <button type="button" class="cookie__btn cookie__btn--ghost" @click="customizing = false">
            {{ t("cookie.back") }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
/* Desktop: one slim row along the bottom edge. Centred in the space left
   of the consultant mascot (right: 140px) so it never covers hero forms
   or the mascot. Was a 300x260 card over the bottom-left of every hero. */
.cookie {
  outline: none;
  position: fixed;
  left: 20px;
  right: 140px;
  bottom: 16px;
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 20px;
  max-width: 760px;
  margin-inline: auto;
  padding: 10px 10px 10px 20px;
  background: var(--lt-surface, #14161d);
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
  border-radius: 14px;
  box-shadow: 0 18px 40px -12px rgba(var(--c-shadow-rgb), calc(0.6 * var(--c-shadow-k))),
    inset 0 1px 0 rgba(var(--c-fg-rgb), 0.04);
  font-family: inherit;
}

.cookie__text {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 13px;
  line-height: 1.45;
  color: var(--lt-ink-muted, #9ca3af);
}

.cookie__link {
  color: var(--lt-link, #7c93ff);
  /* Underline: links must be distinguishable without relying on color (a11y). */
  text-decoration: underline;
  text-underline-offset: 2px;
  transition: color 0.15s;
}
.cookie__link:hover {
  color: var(--lt-link-hover, #a3b3ff);
}

.cookie__actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;
}

.cookie__btn {
  min-height: 44px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  padding: 9px 18px;
  border-radius: 10px;
  cursor: pointer;
  transition: transform 0.15s ease, background 0.15s, color 0.15s,
    border-color 0.15s;
}
.cookie__btn:active {
  transform: translateY(1px);
}

.cookie__btn--accept {
  border: 1px solid var(--c-fill);
  background: var(--c-fill);
  color: var(--lt-on-fill, #111318);
}
.cookie__btn--accept:hover {
  background: var(--lt-fill-hover, #e9e9ee);
  border-color: var(--lt-fill-hover, #e9e9ee);
}

/* Three equal-height choices; reject is as easy as accept. */
.cookie__btn--outline {
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.28 * var(--c-line-k)));
  background: transparent;
  color: var(--lt-ink, var(--c-ink));
}
.cookie__btn--outline:hover {
  background: rgba(var(--c-fg-rgb), 0.06);
}
.cookie__btn--ghost {
  border: 1px solid transparent;
  background: transparent;
  color: var(--lt-ink-muted, #9ca3af);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.cookie__btn--ghost:hover {
  color: var(--lt-ink, var(--c-ink));
}
.cookie__btn:focus-visible,
.cookie__switch:focus-visible {
  outline: 2px solid var(--lt-link, #7c93ff);
  outline-offset: 2px;
}

.cookie__main,
.cookie__panel {
  display: flex;
  align-items: center;
  gap: 20px;
  width: 100%;
}
.cookie--panel {
  max-width: 760px;
  max-height: calc(100vh - 32px);
  overflow-y: auto;
}
.cookie__panel {
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
}
.cookie__panel .cookie__actions {
  justify-content: flex-end;
}
.cookie__list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.cookie__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 8px 0;
}
.cookie__item + .cookie__item {
  border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
}
.cookie__item-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 13px;
  line-height: 1.4;
  color: var(--lt-ink-muted, #9ca3af);
}
.cookie__item-text strong {
  color: var(--lt-ink, var(--c-ink));
  font-weight: 600;
}

/* Switch: native checkbox restyled, keeps keyboard + screen-reader semantics. */
.cookie__switch {
  appearance: none;
  position: relative;
  flex-shrink: 0;
  width: 44px;
  height: 26px;
  margin: 0;
  border-radius: 999px;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.28 * var(--c-line-k)));
  background: rgba(var(--c-fg-rgb), 0.08);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}
.cookie__switch::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--lt-ink-muted, #9ca3af);
  transition: transform 0.15s, background 0.15s;
}
.cookie__switch:checked {
  background: var(--c-fill);
  border-color: var(--c-fill);
}
.cookie__switch:checked::after {
  transform: translateX(18px);
  background: var(--lt-on-fill, #111318);
}
.cookie__switch:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
@media (prefers-reduced-motion: reduce) {
  .cookie__switch,
  .cookie__switch::after {
    transition: none;
  }
}

.cookie-enter-active {
  transition: opacity 0.35s ease, transform 0.45s cubic-bezier(0.16, 1, 0.3, 1);
}
.cookie-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.cookie-enter-from {
  opacity: 0;
  transform: translateY(16px);
}
.cookie-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (prefers-reduced-motion: reduce) {
  .cookie-enter-active,
  .cookie-leave-active {
    transition: opacity 0.2s ease;
  }
  .cookie-enter-from {
    transform: none;
  }
  .cookie__btn {
    transition: none;
  }
}

/* ── Mobile: slim bar pinned to the bottom edge ──
   On small screens the floating card covered both hero CTA buttons, so
   below 640px it becomes a full-width bar of at most ~96px (a shorter
   cookie copy keeps the privacy/cookie links inside the visible text
   instead of clamping them away). */
@media (max-width: 639px) {
  .cookie {
    left: 0;
    right: 0;
    bottom: 0;
    max-width: none;
    margin: 0;
    gap: 12px;
    padding: 8px 12px calc(8px + env(safe-area-inset-bottom)) 16px;
    border-radius: 14px 14px 0 0;
    box-shadow: 0 -12px 32px rgba(var(--c-shadow-rgb), calc(0.45 * var(--c-shadow-k))),
      inset 0 1px 0 rgba(var(--c-fg-rgb), 0.04);
  }

  .cookie__text {
    font-size: 12px;
    line-height: 1.35;
  }

  .cookie__text--full {
    display: none;
  }

  .cookie__btn {
    padding: 7px 12px;
  }

  .cookie__main {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .cookie__actions {
    flex-wrap: wrap;
    gap: 6px;
  }
  .cookie__actions .cookie__btn--accept,
  .cookie__actions .cookie__btn--outline {
    flex: 1 1 auto;
  }
  .cookie--panel {
    max-height: 85vh;
  }
  .cookie__panel .cookie__actions {
    justify-content: stretch;
  }
}

@media (min-width: 640px) {
  .cookie__text--short {
    display: none;
  }
}
</style>
