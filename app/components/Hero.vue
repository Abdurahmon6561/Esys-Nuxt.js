<script setup>
// Background: CSS layers (grain + glow + scrim) over a Three.js cosmos
// (starfield + rocket) rendered by UiCosmosScene.
// Motion: GSAP entrance timeline for text + scrub parallax on bg layers.
import { ref, onMounted, onBeforeUnmount } from "vue";

const { open: openContact } = useContactModal();

const hero = ref(null);
const title = ref(null);
const subtitle = ref(null);
const actions = ref(null);
let scope = null;

onMounted(() => {
  scope = useGsapScope(({ gsap, isReducedMotion }) => {
    // Always keep content visible under reduced motion — no tween, no parallax.
    if (isReducedMotion) return;

    // Entrance: stagger headline → subtitle → actions.
    gsap.timeline({ delay: 0.2 }).from(
      [title.value, subtitle.value, actions.value],
      {
        y: 10,
        duration: 0.65,
        ease: "power3.out",
        stagger: 0.14,
      }
    );

    // Parallax: bg layers drift up as the hero scrolls away. scrub ties
    // the tween to scroll position instead of time. Targets static divs
    // only — the cosmos canvas animates itself.
    const parallax = (sel, y) =>
      gsap.to(sel, {
        y,
        ease: "none",
        scrollTrigger: {
          trigger: hero.value,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

    parallax(".hero__glow", -60);
    parallax(".hero__grain-drift", -40);
  }, hero);
});

onBeforeUnmount(() => {
  scope?.revert();
  scope = null;
});
</script>

<template>
  <section ref="hero" class="hero">
    <!-- Heavy procedural film grain (SVG noise) - textures the gradient -->
    <div class="hero__grain-drift" aria-hidden="true">
      <div class="hero__grain" />
    </div>

    <div class="hero__stars" aria-hidden="true" />

    <!-- Teal glow concentrated at bottom-left + bottom-right corners -->
    <div class="hero__glow" aria-hidden="true" />

    <!-- Top darkening - fades into near-black at the top -->
    <div class="hero__scrim" aria-hidden="true" />

    <!-- Light theme only: planet limb at dawn; its surface is the page ground -->
    <div class="hero__horizon" aria-hidden="true" />

    <!-- Three.js cosmos: realistic starfield + rocket with logo -->
    <ClientOnly>
      <UiCosmosScene class="hero__cosmos" />
    </ClientOnly>

    <!-- Bottom fade - melts hero into the Portfolio section below -->
    <div class="hero__fade" aria-hidden="true" />

    <!-- Content -->
    <div class="hero__content">
      <div class="hero__text">
        <h1 ref="title" class="hero__title">{{ $t("hero.title") }}</h1>
        <p ref="subtitle" class="hero__subtitle">{{ $t("hero.subtitle") }}</p>
      </div>

      <div ref="actions" class="hero__actions">
        <button type="button" class="btn btn--primary" @click="openContact">
          {{ $t("hero.cta_contact") }}
        </button>
        <a href="#portfolio" class="btn btn--ghost">
          {{ $t("hero.cta_projects") }}
        </a>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  width: 100%;
  min-height: 100vh;
  min-height: 100svh;
  overflow: hidden;
  /* Deep matte black base */
  background:
    radial-gradient(120% 80% at 50% 120%, #0a0a0a 0%, #050505 60%, #050505 100%),
    #050505;
  color: var(--c-ink);
}

/* Static stars also carry the atmosphere when WebGL is unavailable. */
.hero__stars {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  opacity: 0.42;
  background-image:
    radial-gradient(1px 1px at 17px 31px, var(--c-ink-1) 65%, transparent),
    radial-gradient(1px 1px at 113px 157px, var(--c-accent) 65%, transparent),
    radial-gradient(1px 1px at 211px 73px, var(--c-ink) 65%, transparent);
  background-size: 251px 239px, 337px 311px, 419px 367px;
  mask-image: linear-gradient(to bottom, transparent, #000 20%, #000 85%, transparent);
}

/* Separate transforms: GSAP moves the wrapper, CSS moves the grain. */
.hero__grain-drift {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  mix-blend-mode: overlay;
}

/* ---------- Film grain ---------- */
.hero__grain {
  position: absolute;
  inset: -10%;
  z-index: 1;
  width: 120%;
  height: 120%;
  pointer-events: none;
  opacity: 0.24;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.92' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 220px 220px;
  will-change: transform;
  animation: grain 7s steps(8) infinite;
}

@keyframes grain {
  0% { transform: translate3d(0, 0, 0); }
  10% { transform: translate3d(-3%, -2%, 0); }
  20% { transform: translate3d(2%, 3%, 0); }
  30% { transform: translate3d(-1%, 1%, 0); }
  40% { transform: translate3d(3%, -3%, 0); }
  50% { transform: translate3d(-2%, 2%, 0); }
  60% { transform: translate3d(1%, -1%, 0); }
  70% { transform: translate3d(-3%, 3%, 0); }
  80% { transform: translate3d(2%, -2%, 0); }
  90% { transform: translate3d(-1%, -3%, 0); }
  100% { transform: translate3d(0, 0, 0); }
}

/* ---------- Teal glow at bottom-left + bottom-right corners (screen) ---------- */
.hero__glow {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  mix-blend-mode: screen;
  background:
    radial-gradient(
      70% 55% at 4% 104%,
      rgba(var(--c-accent-rgb), 0.55) 0%,
      rgba(40, 175, 190, 0.28) 30%,
      rgba(15, 90, 110, 0.08) 58%,
      rgba(0, 0, 0, 0) 78%
    ),
    radial-gradient(
      70% 55% at 96% 104%,
      rgba(var(--c-accent-rgb), 0.55) 0%,
      rgba(40, 175, 190, 0.28) 30%,
      rgba(15, 90, 110, 0.08) 58%,
      rgba(0, 0, 0, 0) 78%
    );
  will-change: opacity;
  animation: glowPulse 7s ease-in-out infinite;
}

@keyframes glowPulse {
  0%, 100% { opacity: 0.92; }
  50% { opacity: 1; }
}

/* ---------- Top darkening - fades into near-black at the top ---------- */
.hero__scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  /* Black multiply is identical to normal alpha blending. */
  background: linear-gradient(
    to bottom,
    #000000 0%,
    rgba(0, 0, 0, 0.85) 18%,
    rgba(0, 0, 0, 0.35) 45%,
    rgba(0, 0, 0, 0) 72%,
    rgba(0, 0, 0, 0) 100%
  );
}

/* ---------- Three.js cosmos layer (starfield + rocket) ---------- */
.hero__cosmos {
  z-index: 1;
}

/* ---------- Content ---------- */
.hero__content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.75rem;
  min-height: 100vh;
  min-height: 100svh;
  padding: 6rem 1.5rem;
  text-align: center;
}

.hero__text {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
}

.hero__title {
  max-width: 23ch;
  text-wrap: balance;
  margin: 0;
  font-size: clamp(2rem, 5vw, 4rem);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.hero__subtitle {
  max-width: 54ch;
  margin: 0;
  font-size: clamp(1rem, 2vw, 1.375rem);
  line-height: 1.5;
  color: var(--c-ink-1);
}

.btn:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 4px; }

/* Actions */
.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  justify-content: center;
  margin-top: 0.5rem;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.875rem 2rem;
  border-radius: 999px;
  font-size: 1rem;
  font-weight: 600;
  text-decoration: none;
  font-family: inherit;
  line-height: 1.2;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.btn--primary {
  background: var(--c-ink);
  border: 1px solid var(--c-ink);
  color: var(--c-on-fill);
}

.btn--primary:hover {
  background: var(--c-fill);
}

.btn--ghost {
  background: transparent;
  color: var(--c-ink);
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.4 * var(--c-line-k)));
}

.btn--ghost:hover {
  border-color: var(--c-ink);
  background: rgba(var(--c-ink-rgb), 0.08);
}

/* ---------- Bottom fade into Portfolio (#05051a) ---------- */
.hero__fade {
  position: absolute;
  inset: auto 0 0 0;
  z-index: 1;
  height: 34vh;
  pointer-events: none;
  background: linear-gradient(
    to bottom,
    rgba(5, 5, 5, 0) 0%,
    rgba(var(--c-ground-rgb), 0.55) 45%,
    var(--c-ground) 100%
  );
}

/* Planet limb: hidden in dark theme, where the hero is deep space. */
.hero__horizon {
  display: none;
}

/* ---------- Light theme: dawn over the planet limb ----------
   Not "space on white paper": a high-altitude sky that deepens upward,
   a pearl band of air above a curved horizon, and the planet surface
   that becomes the page ground the next section sits on. */
html[data-theme="light"] .hero {
  background:
    var(--c-grain) 0 0 / 200px repeat,
    linear-gradient(
      to bottom,
      #b9cde6 0%,
      #cbdaee 22%,
      #dde7f3 46%,
      #ebf0f6 66%,
      #f4f1ec 80%,
      #f3f5f9 100%
    );
}
/* Light theme grain is the first .hero background layer (--c-grain) */
html[data-theme="light"] .hero__grain-drift {
  display: none;
}
/* Dawn light: warm bloom where the sun sits behind the limb, cool air at the flanks */
html[data-theme="light"] .hero__glow {
  mix-blend-mode: normal;
  animation: none;
  background:
    radial-gradient(30% 22% at 50% 80%, rgba(255, 205, 150, 0.6) 0%, rgba(255, 220, 186, 0.26) 45%, rgba(255, 232, 210, 0) 78%),
    radial-gradient(70% 30% at 50% 79%, rgba(140, 222, 218, 0.4) 0%, rgba(140, 222, 218, 0) 70%);
}
/* Upper atmosphere: thin navy dusk only at the very top edge */
html[data-theme="light"] .hero__scrim {
  background: linear-gradient(
    to bottom,
    rgba(120, 148, 196, 0.38) 0%,
    rgba(150, 175, 214, 0.14) 16%,
    rgba(150, 175, 214, 0) 40%
  );
}
/* CSS stars (mobile + pre-WebGL): pale blue glints, never dark specks */
html[data-theme="light"] .hero__stars {
  opacity: 0.7;
  background-image:
    radial-gradient(1px 1px at 17px 31px, rgba(255, 255, 255, 0.95) 65%, transparent),
    radial-gradient(1.5px 1.5px at 113px 157px, rgba(255, 255, 255, 0.85) 60%, transparent),
    radial-gradient(1px 1px at 211px 73px, rgba(70, 104, 160, 0.45) 65%, transparent);
  mask-image: linear-gradient(to bottom, #000 0%, #000 40%, transparent 72%);
}

/* The limb: an enormous ellipse whose top edge is the horizon curve.
   Rim = bright air line + teal atmosphere; inset shade gives curvature. */
html[data-theme="light"] .hero__horizon {
  display: block;
  position: absolute;
  z-index: 1;
  left: 50%;
  top: 80%;
  width: max(240vw, 2400px);
  aspect-ratio: 3 / 1;
  border-radius: 50%;
  transform: translateX(-50%);
  pointer-events: none;
  background: radial-gradient(
    50% 50% at 50% 50%,
    var(--c-ground) 97%,
    #e6eef4 99.2%,
    #dbe8ef 100%
  );
  box-shadow:
    0 -1px 0 rgba(255, 255, 255, 0.95),
    0 -3px 2px rgba(120, 214, 208, 0.55),
    0 -18px 40px rgba(120, 206, 212, 0.38),
    0 -70px 120px rgba(170, 214, 236, 0.45),
    inset 0 26px 46px -18px rgba(98, 170, 190, 0.32);
}
@media (max-width: 640px) {
  html[data-theme="light"] .hero__horizon {
    top: 86%;
    width: 460vw;
  }
  /* Narrow sky: a 30%-wide bloom collapses into a spot; spread it along the limb */
  html[data-theme="light"] .hero__glow {
    background:
      radial-gradient(90% 16% at 50% 86%, rgba(255, 210, 160, 0.42) 0%, rgba(255, 226, 196, 0.16) 50%, rgba(255, 232, 210, 0) 80%),
      radial-gradient(120% 22% at 50% 85%, rgba(140, 222, 218, 0.38) 0%, rgba(140, 222, 218, 0) 70%);
  }
}
/* The limb surface already is the page ground: no extra fade needed. */
html[data-theme="light"] .hero__fade {
  display: none;
}

/* Respect reduced-motion: keep background visible, freeze animation.
   The cosmos canvas handles its own reduced-motion (static frame). */
@media (prefers-reduced-motion: reduce) {
  .hero__grain,
  .hero__glow {
    animation: none;
  }
}
</style>