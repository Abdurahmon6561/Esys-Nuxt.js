<script setup>
// Scroll-driven illustrations for the own-products cards.
//   mail  - letters from three company addresses drop into one envelope,
//           the flap closes and an "@" seal lands on it.
//   sites - loose blocks snap into a browser window. The last slot stays
//           dashed on purpose: the product is still being built.
//
// The markup is the finished picture, so SSR, no-JS and reduced-motion users
// see a complete drawing. GSAP only scrubs from the scattered state to it.
const props = defineProps({
  kind: { type: String, required: true, validator: (v) => ["mail", "sites"].includes(v) },
});

// Start offsets are relative to each part's resting place in the drawing.
const LETTERS = [
  { id: "sales", from: { x: -160, y: -92, rotation: -14 } },
  { id: "info", from: { x: 152, y: -84, rotation: 12 } },
  { id: "hr", from: { x: -156, y: 38, rotation: 9 } },
];
const BLOCKS = [
  { selector: ".pa-nav", from: { x: -74, y: 62, rotation: -7 } },
  { selector: ".pa-copy", from: { x: -52, y: -38, rotation: 8 } },
  { selector: ".pa-photo", from: { x: 66, y: 34, rotation: -11 } },
  { selector: ".pa-tile--1", from: { x: -58, y: -30, rotation: 13 } },
  { selector: ".pa-tile--2", from: { x: 116, y: -118, rotation: -9 } },
];
const ABOVE_ENVELOPE = -92;

const root = ref(null);
let scope = null;

const buildMail = (tl) => {
  LETTERS.forEach(({ id, from }, i) => {
    const at = i * 0.55;
    tl.from(`.pa-path--${id}`, { strokeDashoffset: 1, duration: 0.8, ease: "none" }, at)
      .fromTo(
        `.pa-letter--${id}`,
        { ...from, transformOrigin: "50% 50%" },
        { x: 0, y: ABOVE_ENVELOPE, rotation: 0, duration: 1, ease: "power1.inOut" },
        at,
      )
      .to(`.pa-letter--${id}`, { y: 0, duration: 0.5, ease: "power1.in" });
  });
  tl.fromTo(".pa-flap--open", { scaleY: 1 }, { scaleY: 0, svgOrigin: "220 106", duration: 0.3, ease: "power1.in" })
    .from(".pa-flap--closed", { scaleY: 0, svgOrigin: "220 106", duration: 0.35, ease: "power1.out" })
    .from(".pa-seal", { scale: 0, rotation: -50, transformOrigin: "50% 50%", duration: 0.5, ease: "back.out(2)" });
};

const buildSites = (tl) => {
  BLOCKS.forEach(({ selector, from }, i) => {
    tl.from(
      selector,
      { ...from, transformOrigin: "50% 50%", duration: 1, ease: "power2.inOut" },
      i * 0.4,
    );
  });
  tl.from(".pa-cursor", { x: 150, y: 66, duration: 1.1, ease: "power2.inOut" }, "-=0.5")
    .from(".pa-button", { opacity: 0.25, duration: 0.3 }, "-=0.2");
};

onMounted(() => {
  scope = useGsapScope(({ gsap, isReducedMotion }) => {
    if (isReducedMotion) return;
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: root.value,
        start: "top 90%",
        end: "bottom 60%",
        scrub: 0.6,
      },
    });
    if (props.kind === "mail") buildMail(tl);
    else buildSites(tl);
  }, root);
});

onBeforeUnmount(() => {
  scope?.revert();
  scope = null;
});
</script>

<template>
  <svg
    ref="root"
    class="product-art"
    :class="`product-art--${kind}`"
    viewBox="0 0 440 240"
    fill="none"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-if="kind === 'mail'">
      <path class="pa-path pa-path--sales" pathLength="1" d="M60 44C84 0 190 6 214 104" />
      <path class="pa-path pa-path--info" pathLength="1" d="M384 54C356 4 250 6 228 104" />
      <path class="pa-path pa-path--hr" pathLength="1" d="M72 176C78 110 150 46 206 104" />

      <path class="pa-sheet pa-flap--open" d="M130 106 208 46a20 20 0 0 1 24 0L310 106Z" />
      <rect class="pa-sheet" x="130" y="106" width="180" height="114" rx="12" />

      <g v-for="letter in LETTERS" :key="letter.id" :class="`pa-letter--${letter.id}`">
        <rect class="pa-paper" x="184" y="132" width="72" height="50" rx="6" />
        <path class="pa-mark" d="M196 146h22" />
        <path class="pa-line" d="M196 157h48M196 168h34" />
      </g>

      <path class="pa-sheet" d="M130 106v102a12 12 0 0 0 12 12h156a12 12 0 0 0 12-12V106l-78 60a20 20 0 0 1-24 0Z" />
      <path class="pa-sheet pa-flap--closed" d="M130 106h180l-77 68a20 20 0 0 1-26 0Z" />

      <g class="pa-seal">
        <circle class="pa-seal-disc" cx="220" cy="168" r="25" />
        <circle class="pa-seal-mark" cx="220" cy="168" r="5.5" />
        <path class="pa-seal-mark" d="M225.5 162.5v7a5 5 0 0 0 9 2.8A15 15 0 1 0 227 181.3" />
      </g>

      <g class="pa-chip"><rect x="12" y="44" width="82" height="32" rx="16" /><text x="53" y="65">sales@</text></g>
      <g class="pa-chip"><rect x="346" y="54" width="74" height="32" rx="16" /><text x="383" y="75">info@</text></g>
      <g class="pa-chip"><rect x="28" y="176" width="58" height="32" rx="16" /><text x="57" y="197">hr@</text></g>
    </template>

    <template v-else>
      <rect class="pa-sheet" x="70" y="18" width="300" height="204" rx="14" />
      <path class="pa-edge" d="M70 46h300" />
      <circle class="pa-dot" cx="86" cy="32" r="3" />
      <circle class="pa-dot" cx="97" cy="32" r="3" />
      <circle class="pa-dot" cx="108" cy="32" r="3" />
      <rect class="pa-address" x="126" y="24" width="152" height="16" rx="8" />
      <text class="pa-domain" x="202" y="36">esys.site</text>

      <rect class="pa-slot" x="84" y="56" width="272" height="18" rx="5" />
      <rect class="pa-slot" x="84" y="82" width="140" height="74" rx="7" />
      <rect class="pa-slot" x="232" y="82" width="124" height="74" rx="7" />
      <rect class="pa-slot" x="84" y="164" width="85" height="46" rx="7" />
      <rect class="pa-slot" x="177.5" y="164" width="85" height="46" rx="7" />
      <rect class="pa-slot pa-slot--next" x="271" y="164" width="85" height="46" rx="7" />
      <path class="pa-plus" d="M313.5 180v14M306.5 187h14" />

      <g class="pa-nav">
        <rect class="pa-paper" x="84" y="56" width="272" height="18" rx="5" />
        <path class="pa-mark" d="M94 65h20" />
        <path class="pa-line" d="M272 65h18M300 65h18M328 65h18" />
      </g>
      <g class="pa-copy">
        <rect class="pa-paper" x="84" y="82" width="140" height="74" rx="7" />
        <path class="pa-title" d="M97 97h88" />
        <path class="pa-line" d="M97 110h108M97 120h72" />
        <rect class="pa-button" x="95" y="131" width="58" height="16" rx="8" />
      </g>
      <g class="pa-photo">
        <rect class="pa-paper" x="232" y="82" width="124" height="74" rx="7" />
        <circle class="pa-sun" cx="328" cy="102" r="8" />
        <path class="pa-hill" d="M233 146l32-34a6 6 0 0 1 9 0l22 24 11-10a6 6 0 0 1 8 0l40 27a7 7 0 0 1-6 2H240a7 7 0 0 1-7-7Z" />
      </g>
      <g class="pa-tile--1">
        <rect class="pa-paper" x="84" y="164" width="85" height="46" rx="7" />
        <path class="pa-mark" d="M96 178h18" />
        <path class="pa-line" d="M96 189h56M96 198h36" />
      </g>
      <g class="pa-tile--2">
        <rect class="pa-paper" x="177.5" y="164" width="85" height="46" rx="7" />
        <path class="pa-mark" d="M189 178h18" />
        <path class="pa-line" d="M189 189h56M189 198h36" />
      </g>
      <path class="pa-cursor" d="M141 138l5 22 5-8 9-2Z" />
    </template>
  </svg>
</template>

<style scoped>
.product-art {
  --pa-edge: rgba(var(--c-fg-rgb), 0.2);
  display: block;
  width: 100%;
  height: auto;
}

.pa-sheet {
  fill: var(--c-panel);
  stroke: var(--pa-edge);
  stroke-width: 1.5;
}

.pa-paper {
  fill: var(--c-panel-2);
  stroke: var(--pa-edge);
  stroke-width: 1.5;
}

.pa-edge {
  stroke: var(--pa-edge);
  stroke-width: 1.5;
}

.pa-line {
  stroke: rgba(var(--c-fg-rgb), 0.28);
  stroke-width: 3;
}

.pa-title {
  stroke: var(--c-ink);
  stroke-width: 6;
}

.pa-mark {
  stroke: var(--c-accent);
  stroke-width: 4;
}

.pa-path {
  stroke: rgba(var(--c-accent-rgb), 0.45);
  stroke-width: 1.5;
  stroke-dasharray: 1;
}

.pa-seal-disc,
.pa-button,
.pa-sun {
  fill: var(--c-accent);
}

.pa-seal-mark {
  stroke: var(--c-ground);
  stroke-width: 3.5;
}

.pa-chip rect {
  fill: var(--c-panel-2);
  stroke: var(--pa-edge);
  stroke-width: 1.5;
}

.pa-chip text {
  fill: var(--c-ink);
  font-size: 16px;
  font-weight: 600;
  text-anchor: middle;
}

.pa-dot,
.pa-address {
  fill: rgba(var(--c-fg-rgb), 0.14);
}

.pa-domain {
  fill: var(--c-ink-2);
  font-size: 11px;
  font-weight: 500;
  text-anchor: middle;
}

.pa-slot {
  stroke: rgba(var(--c-fg-rgb), 0.16);
  stroke-width: 1.25;
  stroke-dasharray: 4 5;
}

.pa-slot--next {
  stroke: rgba(var(--c-accent-rgb), 0.7);
}

.pa-plus {
  stroke: var(--c-accent);
  stroke-width: 2;
}

.pa-hill {
  fill: rgba(var(--c-accent-rgb), 0.28);
}

.pa-cursor {
  fill: var(--c-strong);
  stroke: var(--c-ground);
  stroke-width: 1.5;
}
</style>
