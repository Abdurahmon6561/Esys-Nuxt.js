import {
  CONSENT_EVENT,
  allows,
  gtagConsentState,
  readStoredConsent,
} from "../utils/cookieConsent.js";

// Google tag (GA4 / Google Ads) - loads only when NUXT_PUBLIC_GTAG_ID is set
// AND the visitor consented to analytics or marketing (cookie banner).
// Consent Mode v2: analytics_storage follows "analytics", ad_* follow
// "marketing". No gtag.js request is made before consent.
// SPA navigations are reported via router.afterEach; the initial page view
// comes from the `config` call itself.
export default defineNuxtPlugin(() => {
  const { gtagId } = useRuntimeConfig().public;
  if (!gtagId) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };

  const initial = readStoredConsent();
  window.gtag("consent", "default", gtagConsentState(initial));

  let loaded = false;
  const needsTag = (consent) =>
    allows(consent, "analytics") || allows(consent, "marketing");

  const load = () => {
    if (loaded) return;
    loaded = true;

    window.gtag("js", new Date());
    window.gtag("config", gtagId);

    // Defer the actual gtag.js download until the first interaction, or 6s
    // after load - its evaluation is a long main-thread task (TBT). All
    // calls above are queued in dataLayer and replay once the script loads.
    onInteractionOrAfterLoad(() => {
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${gtagId}`;
      document.head.appendChild(script);
    });
  };

  if (needsTag(initial)) load();

  window.addEventListener(CONSENT_EVENT, (event) => {
    window.gtag("consent", "update", gtagConsentState(event.detail));
    if (needsTag(event.detail)) load();
  });

  const router = useRouter();
  router.afterEach((to, from) => {
    // Skip the initial navigation - `config` above already sent a page_view.
    if (!loaded || !from.matched?.length || to.fullPath === from.fullPath) return;
    window.gtag("event", "page_view", {
      page_path: to.fullPath,
      page_location: window.location.origin + to.fullPath,
    });
  });
});
