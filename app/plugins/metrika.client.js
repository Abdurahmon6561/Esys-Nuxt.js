import { CONSENT_EVENT, allows, readStoredConsent } from "../utils/cookieConsent.js";

// Yandex Metrika - loads only when NUXT_PUBLIC_METRIKA_ID is set AND the
// visitor has given analytics consent (cookie banner). Without consent no
// request to mc.yandex.ru is made; the plugin waits for CONSENT_EVENT.
// SPA navigation is reported via router.afterEach (Metrika only counts
// the initial page load by itself).
export default defineNuxtPlugin(() => {
  const { metrikaId } = useRuntimeConfig().public;
  if (!metrikaId) return;

  let started = false;

  const start = () => {
    if (started) return;
    started = true;

    // Queue stub - calls made before tag.js loads replay once it arrives.
    window.ym =
      window.ym ||
      function () {
        (window.ym.a = window.ym.a || []).push(arguments);
      };
    window.ym.l = 1 * new Date();

    // Defer the tag.js download until the first interaction, or 6s after
    // load - its evaluation is a long main-thread task (TBT). Calls made
    // before then are queued by the stub above and replay on load.
    onInteractionOrAfterLoad(() => {
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://mc.yandex.ru/metrika/tag.js";
      document.head.appendChild(script);
    });

    window.ym(metrikaId, "init", {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
    });
  };

  if (allows(readStoredConsent(), "analytics")) start();
  window.addEventListener(CONSENT_EVENT, (event) => {
    if (allows(event.detail, "analytics")) start();
  });

  const router = useRouter();
  router.afterEach((to, from) => {
    // Skip the initial navigation - `init` already sent the first hit.
    if (!started || !from.matched?.length || to.fullPath === from.fullPath) return;
    // Consent may have been withdrawn after the tag loaded.
    if (!allows(readStoredConsent(), "analytics")) return;
    window.ym(metrikaId, "hit", to.fullPath, { referer: from.fullPath });
  });
});
