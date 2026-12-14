<script setup>
import { ref, onBeforeUnmount, onMounted, nextTick, watch } from "vue";

const { t } = useI18n();
const localePath = useLocalePath();
const { isOpen: contactOpen } = useContactModal();
const { isOpen: consultantOpen } = useConsultant();

const estimateVisible = useState('pricing-estimate-visible', () => false);

const STORAGE_KEY = "cookie_consent";
const visible = useState("cookie-banner-visible", () => false);
const bannerHeight = useState("cookie-banner-height", () => 0);
const bannerEl = ref(null);
let resizeObserver;

const measureBanner = () => {
  bannerHeight.value = bannerEl.value?.getBoundingClientRect().height ?? 0;
};

onMounted(async () => {
  try {
    if (!localStorage.getItem(STORAGE_KEY)) visible.value = true;
  } catch {
    visible.value = true;
  }

  if (!visible.value) return;

  await nextTick();
  measureBanner();

  if (typeof ResizeObserver !== "undefined" && bannerEl.value) {
    resizeObserver = new ResizeObserver(measureBanner);
    resizeObserver.observe(bannerEl.value);
  }
});

watch(visible, (isVisible) => {
  if (!isVisible) bannerHeight.value = 0;
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  bannerHeight.value = 0;
});

const persist = (value) => {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* storage unavailable - dismiss for this session only */
  }
  visible.value = false;
};

const acceptAll = () => {
  persist("accepted");
  // Consent Mode v2 - lift the "denied" defaults set by gtag.client.js.
  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", {
      ad_storage: "granted",
      ad_user_data: "granted",
      ad_personalization: "granted",
      analytics_storage: "granted",
    });
  }
};
</script>

<template>
  <Transition name="cookie">
    <div
      v-if="visible"
      v-show="!contactOpen && !consultantOpen && !estimateVisible"
      ref="bannerEl"
      class="cookie"
      role="dialog"
      :aria-label="t('cookie.ariaLabel')"
      aria-live="polite"
    >
      <i18n-t keypath="cookie.text" tag="p" class="cookie__text cookie__text--full" scope="global">
        <template #privacy>
          <NuxtLink :to="localePath('/privacy')" class="cookie__link">
            {{ t("cookie.privacy") }}
          </NuxtLink>
        </template>
        <template #terms>
          <NuxtLink :to="localePath('/site-builder/terms')" class="cookie__link">
            {{ t("cookie.terms") }}
          </NuxtLink>
        </template>
      </i18n-t>

      <!-- Mobile variant: same links, shorter copy, so the slim bar stays
           ~2 lines tall while the privacy link stays visible and tappable. -->
      <i18n-t keypath="cookie.textShort" tag="p" class="cookie__text cookie__text--short" scope="global">
        <template #privacy>
          <NuxtLink :to="localePath('/privacy')" class="cookie__link">
            {{ t("cookie.privacy") }}
          </NuxtLink>
        </template>
        <template #terms>
          <NuxtLink :to="localePath('/site-builder/terms')" class="cookie__link">
            {{ t("cookie.terms") }}
          </NuxtLink>
        </template>
      </i18n-t>

      <div class="cookie__actions">
        <button class="cookie__btn cookie__btn--accept" @click="acceptAll">
          {{ t("cookie.acceptAll") }}
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
/* Desktop: one slim row along the bottom edge. Centred in the space left
   of the consultant mascot (right: 140px) so it never covers hero forms
   or the mascot. Was a 300x260 card over the bottom-left of every hero. */
.cookie {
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
   cookie copy keeps the privacy/terms links inside the visible text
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
    padding: 7px 16px;
  }
}

@media (min-width: 640px) {
  .cookie__text--short {
    display: none;
  }
}
</style>
