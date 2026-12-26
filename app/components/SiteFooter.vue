<script setup>
// Footer mesh palette per theme: night navy, or a pale sky/teal for light.
const { theme } = useTheme();
const meshColors = computed(() =>
  theme.value === "light"
    ? ["#f3f5f9", "#e4edf4", "#cfe3ec", "#b9dbe2"]
    : ["#05050f", "#0a0a2e", "#13244a", "#1b3a6b"],
);
import { ref, onMounted, onBeforeUnmount } from "vue";
import { FOOTER_PRODUCTS, productUrl } from "~/utils/products";

const { locale } = useI18n();
const localePath = useLocalePath();
// A page that ends with its own call to action (route meta `footerCta: false`)
// is not followed by the studio's one.
const route = useRoute();
const showCta = computed(() => route.meta.footerCta !== false);
// Reopens the cookie banner so consent can be changed or withdrawn.
const cookieBannerOpen = useState("cookie-banner-open", () => false);
const openCookieSettings = () => {
  cookieBannerOpen.value = true;
};
const { open: openContact } = useContactModal();
const track = useTrackEvent();

// Social/contact link clicks → analytics goals (telegram_click, email_click…)
const onSocialClick = (name) => track(`${name.toLowerCase()}_click`);

// Brand + contact.
const brand = "Evolution Systems";
const watermark = "ESYS";
const email = "hi@esys.pro";
const phone = "+998 71 200 11 33";

// Social links; URLs come from utils/socialLinks.js.
const socials = [
  {
    ...SOCIAL_LINKS.telegram,
    path: "M21.94 4.6 18.9 19.2c-.23 1.02-.84 1.27-1.7.79l-4.7-3.47-2.27 2.18c-.25.25-.46.46-.94.46l.34-4.78L18.6 6.3c.38-.34-.08-.53-.6-.19L7.27 13.04l-4.66-1.46c-1.01-.32-1.03-1.01.21-1.5L20.64 3.2c.84-.31 1.58.2 1.3 1.4Z",
  },
  {
    ...SOCIAL_LINKS.instagram,
    path: "M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41-.56-.22-.96-.48-1.38-.9-.42-.42-.68-.82-.9-1.38-.16-.42-.36-1.06-.41-2.23-.06-1.27-.07-1.65-.07-4.85s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.17 8.8 2.16 12 2.16Zm0 1.62c-3.15 0-3.5.01-4.74.07-1.14.05-1.76.24-2.18.4-.55.22-.94.47-1.35.88-.41.41-.66.8-.88 1.35-.16.42-.35 1.04-.4 2.18-.06 1.24-.07 1.59-.07 4.74s.01 3.5.07 4.74c.05 1.14.24 1.76.4 2.18.22.55.47.94.88 1.35.41.41.8.66 1.35.88.42.16 1.04.35 2.18.4 1.24.06 1.59.07 4.74.07s3.5-.01 4.74-.07c1.14-.05 1.76-.24 2.18-.4.55-.22.94-.47 1.35-.88.41-.41.66-.8.88-1.35.16-.42.35-1.04.4-2.18.06-1.24.07-1.59.07-4.74s-.01-3.5-.07-4.74c-.05-1.14-.24-1.76-.4-2.18-.22-.55-.47-.94-.88-1.35-.41-.41-.8-.66-1.35-.88-.42-.16-1.04-.35-2.18-.4-1.24-.06-1.59-.07-4.74-.07Zm0 2.76a5.46 5.46 0 1 1 0 10.92 5.46 5.46 0 0 1 0-10.92Zm0 9a3.54 3.54 0 1 0 0-7.08 3.54 3.54 0 0 0 0 7.08Zm6.95-9.2a1.28 1.28 0 1 1-2.55 0 1.28 1.28 0 0 1 2.55 0Z",
  },
  // LinkedIn hidden until the company page is live.
  // {
  //   name: "LinkedIn",
  //   href: "https://linkedin.com/company/esys",
  //   path: "M6.94 5a1.94 1.94 0 1 1-3.88 0 1.94 1.94 0 0 1 3.88 0ZM3.3 8.48h3.3V21H3.3V8.48Zm5.41 0h3.16v1.71h.05c.44-.83 1.51-1.71 3.11-1.71 3.33 0 3.94 2.19 3.94 5.04V21h-3.3v-5.79c0-1.38-.02-3.16-1.93-3.16-1.93 0-2.23 1.51-2.23 3.06V21h-3.3V8.48Z",
  // },
  {
    name: "Email",
    href: `mailto:${email}`,
    path: "M3 5h18c.55 0 1 .45 1 1v12c0 .55-.45 1-1 1H3c-.55 0-1-.45-1-1V6c0-.55.45-1 1-1Zm9 7.13 7.6-4.97c.07-.36-.2-.66-.6-.66H5c-.4 0-.67.3-.6.66L12 12.13Zm0 1.92L4 8.84V18h16V8.84l-8 5.21Z",
  },
];

const links = [
  { label: "footer.links.services", to: "/services" },
  { label: "footer.links.portfolio", to: "/portfolio" },
  { label: "footer.links.blog", to: "/blog" },
  { label: "footer.links.about", to: "/about" },
  { label: "footer.links.contact", to: "/contact" },
  { label: "footer.links.privacy", to: "/privacy" },
];

const serviceLinks = [
  { label: "footer.serviceLinks.websites", to: "/services/websites" },
  { label: "footer.serviceLinks.branding", to: "/services/branding" },
  {
    label: "footer.serviceLinks.webApplications",
    to: "/services/web-applications",
  },
  { label: "footer.serviceLinks.crmSystems", to: "/services/crm-systems" },
  {
    label: "footer.serviceLinks.mobileApplications",
    to: "/services/mobile-applications",
  },
];

const year = new Date().getFullYear();

// Spotlight follows cursor.
const sectionRef = ref(null);

const onPointerMove = (e) => {
  const el = sectionRef.value;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${((e.clientX - rect.left) / rect.width) * 100}%`);
  el.style.setProperty("--my", `${((e.clientY - rect.top) / rect.height) * 100}%`);
};

const onPointerLeave = () => {
  const el = sectionRef.value;
  if (!el) return;
  el.style.setProperty("--mx", "50%");
  el.style.setProperty("--my", "50%");
};

onMounted(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const el = sectionRef.value;
  if (!el) return;
  el.addEventListener("pointermove", onPointerMove);
  el.addEventListener("pointerleave", onPointerLeave);
});

onBeforeUnmount(() => {
  const el = sectionRef.value;
  if (!el) return;
  el.removeEventListener("pointermove", onPointerMove);
  el.removeEventListener("pointerleave", onPointerLeave);
});
</script>

<template>
  <footer ref="sectionRef" class="footer">
    <ClientOnly>
      <UiMeshGradientBg
        :colors="meshColors"
        :speed="0.35"
      />
    </ClientOnly>

    <!-- Top fade - eases the portfolio solid bg into the footer mesh -->
    <div class="footer__fade" aria-hidden="true" />
    <div class="footer__noise" aria-hidden="true" />
    <div class="footer__spotlight" aria-hidden="true" />

    <div class="footer__inner">
      <!-- CTA scene -->
      <div v-if="showCta" class="footer__cta">
        <p class="footer__eyebrow">{{ $t("footer.ctaEyebrow") }}</p>
        <h2 class="footer__prompt">{{ $t("footer.prompt") }}</h2>
        <div class="footer__actions">
          <button type="button" class="footer__btn footer__btn--primary" @click="openContact">
            <span>{{ $t("footer.cta") }}</span>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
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
          <a
            :href="`mailto:${email}`"
            class="footer__btn footer__btn--ghost"
            @click="track('email_click')"
          >
            {{ $t("footer.email") }}
          </a>
          <a
            :href="`tel:${phone.replace(/\s/g, '')}`"
            class="footer__btn footer__btn--ghost"
            @click="track('phone_click')"
          >
            {{ phone }}
          </a>
        </div>
      </div>

      <!-- Service links -->
      <div class="footer__services">
        <h3 class="footer__services-title">{{ $t("footer.links.services") }}</h3>
        <nav
          class="footer__services-nav"
          :aria-label="$t('footer.links.services')"
        >
          <NuxtLink
            v-for="link in serviceLinks"
            :key="link.to"
            :to="localePath(link.to)"
            class="footer__link"
          >
            {{ $t(link.label) }}
          </NuxtLink>
        </nav>
      </div>

      <!-- Own products -->
      <div class="footer__services">
        <h3 class="footer__services-title">{{ $t("footer.links.products") }}</h3>
        <nav
          class="footer__services-nav"
          :aria-label="$t('footer.links.products')"
        >
          <template v-for="product in FOOTER_PRODUCTS" :key="product.id">
            <a
              v-if="productUrl(product.id, locale)"
              :href="productUrl(product.id, locale)"
              target="_blank"
              rel="noopener"
              class="footer__link"
            >
              {{ $t(`homeProducts.items.${product.id}.name`) }}
            </a>
            <NuxtLink v-else :to="localePath(product.page)" class="footer__link">
              {{ $t(`homeProducts.items.${product.id}.name`) }}
            </NuxtLink>
          </template>
        </nav>
      </div>

      <!-- Free tools -->
      <div class="footer__services">
        <h3 class="footer__services-title">{{ $t("footer.links.tools") }}</h3>
        <nav
          class="footer__services-nav"
          :aria-label="$t('footer.links.tools')"
        >
          <NuxtLink
            v-for="tool in TOOLS"
            :key="tool.id"
            :to="localePath({ name: tool.route })"
            class="footer__link"
          >
            {{ $t(`footer.toolLinks.${tool.id}`) }}
          </NuxtLink>
          <NuxtLink :to="localePath('/tools')" class="footer__link">
            {{ $t("footer.toolLinks.all") }}
          </NuxtLink>
        </nav>
      </div>

      <!-- Compact link bar -->
      <div class="footer__bar">
        <img
          src="/images/logo.webp"
          :alt="brand"
          class="footer__brand-logo logo-dark"
          width="294"
          height="94"
          loading="lazy"
        />
        <img
          src="/images/logo-color.svg"
          :alt="brand"
          class="footer__brand-logo logo-light"
          width="144"
          height="48"
          loading="lazy"
        />
        <nav class="footer__nav" :aria-label="brand">
          <NuxtLink
            v-for="link in links"
            :key="link.to"
            :to="localePath(link.to)"
            class="footer__link"
          >
            {{ $t(link.label) }}
          </NuxtLink>
        </nav>
        <ul class="footer__socials">
          <li v-for="s in socials" :key="s.name">
            <a
              :href="s.href"
              class="footer__social"
              :aria-label="s.name"
              target="_blank"
              rel="noopener noreferrer"
              @click="onSocialClick(s.name)"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path :d="s.path" fill="currentColor" />
              </svg>
            </a>
          </li>
        </ul>
      </div>

      <!-- Watermark -->
      <div class="footer__mark" aria-hidden="true">
        <span class="footer__watermark">{{ watermark }}</span>
      </div>

      <!-- Bottom bar -->
      <div class="footer__bottom">
        <p class="footer__copy">© {{ year }} {{ $t("footer.rights") }}</p>
        <button type="button" class="footer__cookie-settings" @click="openCookieSettings">
          {{ $t("cookie.settings") }}
        </button>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  position: relative;
  width: 100%;
  overflow: hidden;
  background: var(--color-ground, var(--c-ground));
  color: var(--color-text-primary, var(--c-ink));
  --mx: 50%;
  --my: 50%;
}

/* Top fade - blends the Portfolio solid bg (#05051a) into the footer mesh
   so the seam between sections disappears. Mirrors the hero's bottom fade. */
.footer__fade {
  position: absolute;
  inset: 0 0 auto 0;
  z-index: 1;
  height: 28vh;
  pointer-events: none;
  background: linear-gradient(to bottom, var(--c-ground) 0%, rgba(var(--c-ground-rgb), 0) 100%);
}

.footer__noise {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background-image: url("/images/noise-bg.png");
  background-size: 200px;
  background-repeat: repeat;
  opacity: 0.2;
  mix-blend-mode: overlay;
}

.footer__spotlight {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background: radial-gradient(
    420px circle at var(--mx) var(--my),
    rgba(var(--c-sky-rgb), 0.18),
    rgba(var(--c-sky-rgb), 0) 70%
  );
  mix-blend-mode: screen;
  transition: background 0.12s ease-out;
}

.footer__inner {
  position: relative;
  z-index: 3;
  max-width: 1100px;
  margin: 0 auto;
  padding: 4.5rem 1.5rem 1.75rem;
}

/* ── CTA scene ── */
.footer__cta {
  text-align: center;
  padding: 1.5rem 0 3.5rem;
}

.footer__eyebrow {
  margin: 0 0 1rem;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(var(--c-sky-rgb), calc(0.75 + 0.25 * var(--c-text-lift)));
}

.footer__prompt {
  margin: 0 auto;
  max-width: 18ch;
  font-size: clamp(2.2rem, 6vw, 4.5rem);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.03em;
  color: var(--c-strong);
  background: linear-gradient(180deg, var(--c-strong) 0%, rgba(var(--c-ink-rgb), 0.55) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

@supports not (background-clip: text) {
  .footer__prompt {
    -webkit-text-fill-color: initial;
    color: var(--c-strong);
  }
}

@media (forced-colors: active) {
  .footer__prompt {
    -webkit-text-fill-color: CanvasText;
    color: CanvasText;
  }
}

.footer__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.875rem;
  margin-top: 2.25rem;
}

.footer__btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.9rem 1.9rem;
  border-radius: 999px;
  font-size: 1rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: transform 0.25s ease, box-shadow 0.25s ease,
    background 0.25s ease, border-color 0.25s ease, color 0.25s ease;
}

.footer__btn--primary {
  border: none;
  background: var(--c-ink);
  color: var(--c-on-fill);
}

.footer__btn--primary:hover,
.footer__btn--primary:focus-visible {
  transform: scale(1.04);
  box-shadow: 0 0 32px rgba(var(--c-accent-rgb), 0.45);
}

.footer__btn--ghost {
  background: transparent;
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.25 * var(--c-line-k)));
  color: rgba(var(--c-ink-rgb), calc(0.85 + 0.15 * var(--c-text-lift)));
}

.footer__btn--ghost:hover,
.footer__btn--ghost:focus-visible {
  border-color: rgba(var(--c-sky-rgb), calc(0.6 * var(--c-line-k)));
  color: var(--c-strong);
}

.footer__btn:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 3px;
}

/* ── Service links ── */
/* Fixed title column so the services and tools rows line up. */
.footer__services {
  display: grid;
  grid-template-columns: 10rem 1fr;
  align-items: baseline;
  gap: 1.5rem 3rem;
  padding: 2rem 0;
  border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
}

.footer__services-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(var(--c-sky-rgb), calc(0.75 + 0.25 * var(--c-text-lift)));
}

.footer__services-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1.75rem;
}

/* ── Link bar ── */
.footer__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  padding-top: 2rem;
  border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
}

.footer__brand-logo {
  display: block;
  height: 28px;
  width: auto;
}

.footer__socials {
  display: flex;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.footer__social {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.75rem;
  color: rgba(var(--c-ink-rgb), calc(0.55 + 0.45 * var(--c-text-lift)));
  transition: color 0.25s ease, background 0.25s ease, transform 0.25s ease;
}

.footer__social:hover,
.footer__social:focus-visible {
  color: var(--c-strong);
  background: rgba(var(--c-fg-rgb), 0.08);
  transform: translateY(-2px);
  outline: none;
}

.footer__nav {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1.75rem;
}

.footer__link {
  font-size: 0.9375rem;
  font-weight: 500;
  color: rgba(var(--c-ink-rgb), calc(0.7 + 0.3 * var(--c-text-lift)));
  text-decoration: none;
  transition: color 0.25s ease;
}

.footer__link:hover,
.footer__link:focus-visible {
  color: var(--c-strong);
}

@media (max-width: 640px) {
  .footer__services {
    grid-template-columns: 1fr;
    text-align: center;
  }

  .footer__services-nav {
    flex-direction: column;
    align-items: center;
  }

  .footer__bar {
    flex-direction: column;
    justify-content: center;
    text-align: center;
  }
}

/* ── Watermark ── */
.footer__mark {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 2rem 0 0.5rem;
  min-height: clamp(90px, 13vw, 180px);
}

.footer__watermark {
  font-size: clamp(4.5rem, 22vw, 17rem);
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1;
  white-space: nowrap;
  color: transparent;
  background: linear-gradient(
    180deg,
    rgba(var(--c-ink-rgb), 0.16),
    rgba(var(--c-ink-rgb), 0.02) 70%,
    transparent
  );
  -webkit-background-clip: text;
  background-clip: text;
  user-select: none;
}

/* ── Bottom bar ── */
.footer__bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
  text-align: center;
}

.footer__copy {
  margin: 0;
  font-size: 0.8125rem;
  color: rgba(var(--c-ink-rgb), calc(0.5 + 0.5 * var(--c-text-lift)));
}

.footer__cookie-settings {
  padding: 8px 4px;
  border: 0;
  background: none;
  font: inherit;
  font-size: 0.8125rem;
  color: rgba(var(--c-ink-rgb), calc(0.5 + 0.5 * var(--c-text-lift)));
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}
.footer__cookie-settings:hover,
.footer__cookie-settings:focus-visible {
  color: var(--color-text-primary, var(--c-ink));
}

@media (max-width: 560px) {
  .footer__bottom {
    justify-content: center;
    text-align: center;
  }
}

@media (prefers-reduced-motion: reduce) {
  .footer__spotlight {
    display: none;
  }
  .footer__social,
  .footer__btn {
    transition: none;
  }
  .footer__btn--primary:hover,
  .footer__btn--primary:focus-visible {
    transform: none;
    box-shadow: none;
  }
}

/* Light theme: screen blending cannot tint paper, so the cursor light multiplies */
.footer__brand-logo.logo-light { display: none; }
html[data-theme="light"] .footer__brand-logo.logo-dark { display: none; }
html[data-theme="light"] .footer__brand-logo.logo-light { display: block; }
html[data-theme="light"] .footer__spotlight {
  mix-blend-mode: multiply;
}
html[data-theme="light"] .footer__noise {
  opacity: 0.1;
  mix-blend-mode: multiply;
}
</style>
