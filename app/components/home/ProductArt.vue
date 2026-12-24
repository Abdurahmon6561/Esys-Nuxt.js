<script setup>
// Scroll-driven illustrations for the own-products cards. The scene markup is
// the finished picture, so SSR, no-JS and reduced-motion visitors get a
// complete drawing. With motion allowed:
//   scroll - GSAP scrubs the scene from its opening state to that picture
//            while the whole drawing is on screen (utils/productArt.js);
//   idle   - once assembled and visible, quiet CSS loops keep it alive; they
//            stop as soon as it scrolls away or is scrubbed apart
//            (product-art.css).
import { alreadyOnShow, buildMailTimeline, buildSitesTimeline } from "~/utils/productArt";

const props = defineProps({
  kind: { type: String, required: true, validator: (kind) => ["mail", "sites"].includes(kind) },
});

const BUILDERS = { mail: buildMailTimeline, sites: buildSitesTimeline };
// Scrub smoothing settles just short of 1.
const ASSEMBLED_AT = 0.985;

// True only while Nuxt hydrates a server-rendered page: the one case where a
// visitor can see the drawing before these scripts run.
const hydrating = Boolean(useNuxtApp().isHydrating);

const root = ref(null);
const assembled = ref(false);
const onScreen = ref(false);
let scope = null;
let observer = null;

onMounted(() => {
  const el = root.value;
  if (!el) return;

  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(([entry]) => {
      onScreen.value = entry.isIntersecting;
    });
    observer.observe(el);
  }

  // Already being looked at: rewinding the picture to its opening state would
  // read as a glitch, so it stays assembled and only idles.
  if (alreadyOnShow({ hydrating, top: el.getBoundingClientRect().top, viewport: window.innerHeight })) {
    assembled.value = true;
    return;
  }

  scope = useGsapScope(({ gsap, isReducedMotion }) => {
    if (isReducedMotion) return;
    const tl = gsap.timeline({
      // Plays only while the whole drawing is in view: from its bottom edge
      // entering the screen until its middle is a little above centre.
      scrollTrigger: { trigger: el, start: "bottom bottom", end: "center 38%", scrub: 0.7 },
      onUpdate: () => {
        assembled.value = tl.progress() >= ASSEMBLED_AT;
      },
    });
    BUILDERS[props.kind]({ gsap, tl, q: gsap.utils.selector(el) });
  }, root);
});

onBeforeUnmount(() => {
  scope?.revert();
  scope = null;
  observer?.disconnect();
});
</script>

<template>
  <div ref="root" class="product-art" :class="{ 'is-idle': assembled && onScreen }">
    <HomeProductArtMail v-if="kind === 'mail'" />
    <HomeProductArtSites v-else :prompt="$t('homeProducts.art.prompt')" />
  </div>
</template>

<style src="./product-art.css"></style>
