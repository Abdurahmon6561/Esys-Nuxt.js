<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from "vue";

const route = useRoute();
const { locale, locales } = useI18n();
const switchLocalePath = useSwitchLocalePath();
const localePath = useLocalePath();
const { open: openContact } = useContactModal();
const track = useTrackEvent();
const { toggleTheme } = useTheme();

const phone = "+998 71 200 11 33";

const SCROLL_THRESHOLD = 24;
const scrolled = ref(false);
const langOpen = ref(false);
const mobileMenuOpen = ref(false);
const langRef = ref(null);
const nav = ref(null);
const cta = ref(null);

useMagnetic(cta, 0.4);

// Labels are i18n keys - rendered via $t() in the template.
const links = [
  { label: "nav.services", to: "/services" },
  { label: "nav.pricing", to: "/pricing" },
  { label: "nav.portfolio", to: "/portfolio" },
  { label: "nav.blog", to: "/blog" },
  { label: "nav.about", to: "/about" },
];

const LANG = {
  en: { name: "English", flag: "/images/en.webp" },
  ru: { name: "Русский", flag: "/images/ru.webp" },
  uz: { name: "Özbekcha", flag: "/images/uz.webp" },
};

const toggleLang = () => {
  langOpen.value = !langOpen.value;
};

const toggleMobileMenu = () => {
  mobileMenuOpen.value = !mobileMenuOpen.value;
};

const closeMobileMenu = () => {
  mobileMenuOpen.value = false;
};

const onScroll = () => {
  scrolled.value = window.scrollY > SCROLL_THRESHOLD;
};

const onClickOutside = (e) => {
  if (langRef.value && !langRef.value.contains(e.target)) {
    langOpen.value = false;
  }
};

const onKeydown = (e) => {
  if (e.key === "Escape") {
    mobileMenuOpen.value = false;
    langOpen.value = false;
  }
};

watch(
  () => route.fullPath,
  () => {
    mobileMenuOpen.value = false;
    langOpen.value = false;
  }
);

onMounted(() => {
  document.addEventListener("click", onClickOutside);
  window.addEventListener("keydown", onKeydown);

  // A boolean scroll threshold does not need the animation engine site-wide.
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
});

onBeforeUnmount(() => {
  document.removeEventListener("click", onClickOutside);
  window.removeEventListener("keydown", onKeydown);
  window.removeEventListener("scroll", onScroll);
});
</script>

<template>
  <header ref="nav" class="navbar" :class="{ 'is-scrolled': scrolled }">
    <div class="navbar__inner" :class="{ 'is-compact': scrolled }">
      <NuxtLink :to="localePath('/')" class="navbar__logo">
        <img class="logo-dark" src="/images/logo.webp" alt="Evolution Systems" width="294" height="94" />
        <img class="logo-light" src="/images/logo-color.svg" alt="Evolution Systems" width="144" height="48" />
      </NuxtLink>

      <div class="navbar__right">
        <nav class="navbar__nav">
          <NuxtLink
            v-for="link in links"
            :key="link.to"
            :to="localePath(link.to)"
            class="navbar__link"
          >
            {{ $t(link.label) }}
          </NuxtLink>
        </nav>

        <!-- Phone - always reachable, icon-only on narrow screens -->
        <a
          :href="`tel:${phone.replace(/\s/g, '')}`"
          class="navbar__phone"
          :aria-label="`${$t('footer.phone')}: ${phone}`"
          @click="track('phone_click')"
        >
          <svg
            class="navbar__phone-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
          </svg>
          <span class="navbar__phone-label">{{ phone }}</span>
        </a>

        <button ref="cta" type="button" class="navbar__cta" @click="openContact">
          {{ $t("hero.cta_contact") }}
        </button>

        <button
          type="button"
          class="theme-toggle"
          :aria-label="$t('nav.theme_toggle')"
          :title="$t('nav.theme_toggle')"
          @click="toggleTheme"
        >
          <!-- Both icons render; html[data-theme] picks one, so SSR markup never mismatches -->
          <svg class="theme-toggle__icon theme-toggle__icon--sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
          </svg>
          <svg class="theme-toggle__icon theme-toggle__icon--moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />
          </svg>
        </button>

        <div ref="langRef" class="lang">
          <button
            class="lang__toggle"
            type="button"
            aria-label="Change language"
            :aria-expanded="langOpen"
            @click="toggleLang"
          >
            <svg
              class="lang__globe"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18" />
              <path d="M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z" />
            </svg>
            <span class="lang__current">{{ LANG[locale]?.name }}</span>
          </button>

          <transition name="lang-fade">
            <ul v-if="langOpen" class="lang__menu">
              <li v-for="l in locales" :key="l.code">
                <NuxtLink
                  :to="switchLocalePath(l.code)"
                  class="lang__item"
                  :class="{ 'is-active': l.code === locale }"
                  @click="langOpen = false"
                >
                  <span class="lang__name">{{ LANG[l.code]?.name }}</span>
                  <svg
                    v-if="l.code === locale"
                    class="lang__check"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.4"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </NuxtLink>
              </li>
            </ul>
          </transition>
        </div>

        <button
          type="button"
          class="navbar__burger"
          :class="{ 'is-open': mobileMenuOpen }"
          :aria-expanded="mobileMenuOpen"
          aria-controls="mobile-nav"
          :aria-label="mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'"
          @click="toggleMobileMenu"
        >
          <span class="navbar__burger-line" />
          <span class="navbar__burger-line" />
        </button>
      </div>
    </div>

    <transition name="mobile-nav">
      <div
        v-if="mobileMenuOpen"
        id="mobile-nav"
        class="mobile-nav"
        role="dialog"
        aria-modal="true"
        aria-label="Навигация"
      >
        <div class="mobile-nav__backdrop" @click="closeMobileMenu" />
        <nav class="mobile-nav__panel">
          <ul class="mobile-nav__list">
            <li v-for="link in links" :key="link.to">
              <NuxtLink
                :to="localePath(link.to)"
                class="mobile-nav__link"
                @click="closeMobileMenu"
              >
                <span>{{ $t(link.label) }}</span>
                <svg
                  class="mobile-nav__arrow"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M5 12h14" />
                  <path d="M12 5l7 7-7 7" />
                </svg>
              </NuxtLink>
            </li>
          </ul>

          <div class="mobile-nav__footer">
            <button
              type="button"
              class="mobile-nav__cta"
              @click="closeMobileMenu(); openContact()"
            >
              {{ $t("hero.cta_contact") }}
            </button>
          </div>
        </nav>
      </div>
    </transition>
  </header>
</template>

<style scoped>
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 50;
  transition:
    background 0.3s ease,
    backdrop-filter 0.3s ease,
    border-color 0.3s ease,
    box-shadow 0.3s ease;
  background: transparent;
  border-bottom: 1px solid transparent;
}

/* Liquid glass - only on the compact pill (after scroll) */
.navbar.is-scrolled {
  background: transparent;
  border-bottom-color: transparent;
  box-shadow: none;
}

.navbar__inner {
  width: 100%;
  max-width: 1600px;
  margin: 0 auto;
  padding: 16px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  will-change: max-width, padding, border-radius;
  transition:
    max-width 0.7s cubic-bezier(0.22, 1, 0.36, 1),
    padding 0.7s cubic-bezier(0.22, 1, 0.36, 1),
    border-radius 0.7s cubic-bezier(0.22, 1, 0.36, 1),
    gap 0.7s cubic-bezier(0.22, 1, 0.36, 1),
    margin 0.7s cubic-bezier(0.22, 1, 0.36, 1),
    background 0.45s ease,
    border-color 0.45s ease,
    box-shadow 0.45s ease;
}

/* Scrolled: compact centered pill - Portfolio/Blog hidden, rest stay put */
.navbar__inner.is-compact {
  max-width: 600px;
  margin: 10px auto 0;
  padding: 8px 10px 8px 18px;
  gap: 16px;
  border-radius: 999px;
  background: rgba(var(--c-card-rgb), calc(0.5 + var(--c-card-boost)));
  backdrop-filter: blur(16px) saturate(160%);
  -webkit-backdrop-filter: blur(16px) saturate(160%);
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.12 * var(--c-line-k)));
  box-shadow: 0 8px 32px rgba(var(--c-shadow-rgb), calc(0.25 * var(--c-shadow-k)));
}

.navbar__inner.is-compact .navbar__nav {
  opacity: 0;
  max-width: 0;
  margin-left: -28px; /* collapse the parent gap too */
  pointer-events: none;
  transition: none; /* hide instantly - no competing animation */
}

.navbar__inner.is-compact .navbar__right {
  gap: 10px;
}

/* Compact pill: CTA matches the 36px icon pills, never wraps */
.navbar__inner.is-compact .navbar__cta {
  height: 36px;
  padding: 0 18px;
  font-size: 14px;
}
.navbar__inner.is-compact .lang__toggle {
  height: 36px;
}

.navbar__logo {
  display: flex;
  align-items: center;
  text-decoration: none;
}

.navbar__logo img {
  height: 32px;
  width: auto;
  display: block;
}

.navbar__right {
  display: flex;
  align-items: center;
  gap: 28px;
}

.navbar__nav {
  display: flex;
  gap: 28px;
  max-width: 560px;
  overflow: hidden;
  white-space: nowrap;
  opacity: 1;
  transition:
    opacity 0.5s ease,
    max-width 0.6s cubic-bezier(0.22, 1, 0.36, 1),
    margin 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

.navbar__right {
  display: flex;
  align-items: center;
  gap: 28px;
  transition: gap 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

.navbar__link {
  color: rgba(var(--c-fg-rgb), calc(0.82 + 0.18 * var(--c-text-lift)));
  text-decoration: none;
  font-size: 15px;
  font-weight: 500;
  transition: color 0.2s ease;
}

.navbar__link:hover {
  color: var(--c-strong);
}

/* Theme toggle - same pill language as the globe, icon only */
.theme-toggle {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.18 * var(--c-line-k)));
  border-radius: 999px;
  background: rgba(var(--c-fg-rgb), 0.06);
  color: rgba(var(--c-fg-rgb), calc(0.9 + 0.1 * var(--c-text-lift)));
  cursor: pointer;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
}
.theme-toggle:hover {
  background: rgba(var(--c-fg-rgb), 0.12);
  border-color: rgba(var(--c-fg-rgb), calc(0.3 * var(--c-line-k)));
}
.theme-toggle:focus-visible,
.lang__toggle:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 2px;
}
.theme-toggle__icon {
  grid-area: 1 / 1;
  width: 18px;
  height: 18px;
  transition:
    opacity 0.3s ease,
    transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
/* Shows the theme you switch to */
.theme-toggle__icon--moon {
  opacity: 0;
  transform: rotate(-60deg) scale(0.6);
}
html[data-theme="light"] .theme-toggle__icon--sun {
  opacity: 0;
  transform: rotate(60deg) scale(0.6);
}
html[data-theme="light"] .theme-toggle__icon--moon {
  opacity: 1;
  transform: none;
}
/* Light theme swaps the white wordmark for the brand-color one */
.navbar__logo .logo-light { display: none; }
html[data-theme="light"] .navbar__logo .logo-dark { display: none; }
html[data-theme="light"] .navbar__logo .logo-light { display: block; }

/* Language globe dropdown */
.lang {
  position: relative;
}

.lang__toggle {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.18 * var(--c-line-k)));
  border-radius: 999px;
  background: rgba(var(--c-fg-rgb), 0.06);
  color: rgba(var(--c-fg-rgb), calc(0.9 + 0.1 * var(--c-text-lift)));
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
}

.lang__toggle:hover {
  background: rgba(var(--c-fg-rgb), 0.12);
  border-color: rgba(var(--c-fg-rgb), calc(0.3 * var(--c-line-k)));
}

.lang__globe {
  width: 18px;
  height: 18px;
}

.lang__menu {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  min-width: 150px;
  width: max-content;
  margin: 0;
  padding: 6px;
  list-style: none;
  border-radius: 16px;
  background: rgba(var(--lt-panel-rgb, 16, 22, 40), calc(0.7 + var(--c-card-boost)));
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.12 * var(--c-line-k)));
  box-shadow:
    0 16px 40px rgba(var(--c-shadow-rgb), calc(0.45 * var(--c-shadow-k))),
    inset 0 1px 0 rgba(var(--c-fg-rgb), 0.08);
}

.lang__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  color: rgba(var(--c-fg-rgb), calc(0.72 + 0.28 * var(--c-text-lift)));
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition:
    background 0.18s ease,
    color 0.18s ease,
    padding-left 0.18s ease;
}

.lang__item:hover {
  background: rgba(var(--c-fg-rgb), 0.09);
  color: var(--c-strong);
  padding-left: 18px;
}

.lang__item.is-active {
  color: var(--c-strong);
  background: rgba(var(--c-sky-rgb), 0.12);
}

.lang__name {
  flex: 1;
}

.lang__check {
  width: 16px;
  height: 16px;
  color: var(--c-sky);
  flex-shrink: 0;
}

.lang-fade-enter-active,
.lang-fade-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.lang-fade-enter-from,
.lang-fade-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* Phone link - pill matching the language toggle */
.navbar__phone {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.18 * var(--c-line-k)));
  border-radius: 999px;
  background: rgba(var(--c-fg-rgb), 0.06);
  color: rgba(var(--c-fg-rgb), calc(0.9 + 0.1 * var(--c-text-lift)));
  text-decoration: none;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
}

.navbar__phone:hover {
  background: rgba(var(--c-fg-rgb), 0.12);
  border-color: rgba(var(--c-fg-rgb), calc(0.3 * var(--c-line-k)));
  color: var(--c-strong);
}

.navbar__phone-icon {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

/* Compact pill: icon only, so the slim scrolled pill keeps its width */
.navbar__inner.is-compact .navbar__phone {
  padding: 8px;
}

.navbar__inner.is-compact .navbar__phone-label {
  display: none;
}

/* Contact us CTA */
.navbar__cta {
  position: relative;
  display: inline-flex;
  align-items: center;
  padding: 10px 22px;
  border: none;
  border-radius: 999px;
  white-space: nowrap;
  font-family: inherit;
  font-size: 15px;
  font-weight: 600;
  color: var(--c-on-fill);
  text-decoration: none;
  background: var(--c-fill);
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(var(--c-shadow-rgb), calc(0.18 * var(--c-shadow-k)));
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}

.navbar__cta:hover {
  transform: translateY(-2px);
  background: var(--c-fill-hover);
  box-shadow: 0 10px 26px rgba(var(--c-shadow-rgb), calc(0.28 * var(--c-shadow-k)));
}

.navbar__cta:active {
  transform: translateY(0);
}

/* Mobile burger button */
.navbar__burger {
  display: none;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 5px;
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: 999px;
  background: rgba(var(--c-fg-rgb), 0.06);
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.18 * var(--c-line-k)));
  cursor: pointer;
  color: var(--c-strong);
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
}

.navbar__burger:hover {
  background: rgba(var(--c-fg-rgb), 0.12);
  border-color: rgba(var(--c-fg-rgb), calc(0.3 * var(--c-line-k)));
}

.navbar__burger-line {
  display: block;
  width: 18px;
  height: 2px;
  background-color: currentColor;
  border-radius: 2px;
  transition:
    transform 0.25s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.25s ease;
  transform-origin: center;
}

.navbar__burger.is-open .navbar__burger-line:first-child {
  transform: translateY(3.5px) rotate(45deg);
}

.navbar__burger.is-open .navbar__burger-line:last-child {
  transform: translateY(-3.5px) rotate(-45deg);
}

/* Mobile nav drawer */
.mobile-nav {
  position: fixed;
  inset: 0;
  top: 68px;
  z-index: 45;
  display: flex;
  flex-direction: column;
}

.mobile-nav__backdrop {
  position: absolute;
  inset: 0;
  background: rgba(var(--lt-scrim-rgb, 3, 4, 15), calc(0.7 * var(--lt-scrim-k, 1)));
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.mobile-nav__panel {
  position: relative;
  z-index: 2;
  margin: 8px 16px 0;
  padding: 18px 20px 24px;
  border-radius: 24px;
  background: rgba(var(--lt-panel-rgb, 14, 20, 38), calc(0.96 + var(--c-card-boost)));
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.12 * var(--c-line-k)));
  box-shadow:
    0 20px 50px rgba(var(--c-shadow-rgb), calc(0.6 * var(--c-shadow-k))),
    inset 0 1px 0 rgba(var(--c-fg-rgb), 0.08);
}

.mobile-nav__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.mobile-nav__link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-radius: 12px;
  color: rgba(var(--c-fg-rgb), calc(0.88 + 0.12 * var(--c-text-lift)));
  text-decoration: none;
  font-size: 16px;
  font-weight: 500;
  letter-spacing: -0.01em;
  transition:
    background 0.18s ease,
    color 0.18s ease;
}

.mobile-nav__link:hover,
.mobile-nav__link:active {
  background: rgba(var(--c-fg-rgb), 0.08);
  color: var(--c-strong);
}

.mobile-nav__arrow {
  width: 18px;
  height: 18px;
  color: rgba(var(--c-sky-rgb), calc(0.7 + 0.3 * var(--c-text-lift)));
  transition: transform 0.2s ease;
}

.mobile-nav__link:hover .mobile-nav__arrow {
  transform: translateX(4px);
  color: var(--c-sky);
}

.mobile-nav__footer {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
}

.mobile-nav__cta {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px 20px;
  border-radius: 999px;
  background: var(--c-fill);
  color: var(--c-on-fill);
  font-size: 15px;
  font-weight: 600;
  border: none;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(var(--c-shadow-rgb), calc(0.2 * var(--c-shadow-k)));
  transition: background 0.2s ease;
}

.mobile-nav__cta:hover {
  background: var(--c-fill-hover);
}

.mobile-nav-enter-active,
.mobile-nav-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.mobile-nav-enter-from,
.mobile-nav-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* Below 1280px the full row (links + phone + CTA + theme + language) no longer
   fits (uz labels are the longest): phone and language collapse to icon pills */
@media (max-width: 1280px) {
  .navbar__nav,
  .navbar__right {
    gap: 20px;
  }
  .navbar__phone {
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
  }
  .navbar__phone-label,
  .lang__current {
    display: none;
  }
  .lang__toggle {
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
  }
}

/* Below 1024px the links move into the burger menu */
@media (max-width: 1024px) {
  .navbar__nav {
    display: none;
  }
  .navbar__burger {
    display: flex;
  }
  .navbar__right {
    gap: 16px;
  }
  /* 44x44 tap targets */
  .navbar__phone,
  .theme-toggle,
  .lang__toggle {
    width: 44px;
    height: 44px;
  }
  /* Compact pill: inset from the edges, 40px buttons so logo + actions + burger fit */
  .navbar__inner.is-compact {
    max-width: min(600px, calc(100% - 20px));
    padding: 6px 6px 6px 16px;
  }
  .navbar__inner.is-compact .navbar__phone,
  .navbar__inner.is-compact .navbar__burger,
  .navbar__inner.is-compact .theme-toggle,
  .navbar__inner.is-compact .lang__toggle {
    width: 40px;
    height: 40px;
    padding: 0;
  }
  .navbar__inner.is-compact .navbar__cta {
    height: 40px;
    padding: 0 16px;
  }
}

@media (max-width: 640px) {
  .navbar__inner {
    padding: 12px 16px;
  }
  .navbar__right {
    gap: 12px;
  }
  .navbar__cta {
    padding: 9px 16px;
    font-size: 14px;
  }
}

/* The CTA can't sit next to 4 icon buttons below ~600px (uz label);
   it stays reachable in the burger menu */
@media (max-width: 600px) {
  .navbar__cta {
    display: none;
  }
}

@media (max-width: 380px) {
  .navbar__inner,
  .navbar__inner.is-compact,
  .navbar__right,
  .navbar__inner.is-compact .navbar__right { gap: 8px; }
  .navbar__logo img { height: 28px; }
  .navbar__phone,
  .navbar__burger,
  .theme-toggle,
  .lang__toggle {
    width: 40px;
    height: 40px;
  }
}
</style>
