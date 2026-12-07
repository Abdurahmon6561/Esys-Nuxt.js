<script setup>
// Small authored illustrations for the About facts. Each scene encodes its
// fact (five layers, three voices, a code window, life after launch) instead
// of repeating one generic icon tile. One drawing language: 1.5 stroke,
// accent for the subject, foreground hairlines for context.
//
// Motion: lines draw themselves once when the scene scrolls into view.
// SSR and no-JS render the finished drawing; JS only "arms" (hides) the
// strokes while the art is still below the fold, so nothing visible ever
// blinks out. Reduced-motion users get the static drawing.
//
// After the draw, each scene keeps a quiet idle loop that repeats its fact
// (layers breathe, voices float, a line retypes, the pulse keeps beating).
// Loops run only while the art is on screen (`is-live`), so four cells cost
// nothing once scrolled past.
const props = defineProps({
  kind: { type: String, required: true },
  // position in the row, staggers the draw across the four facts
  index: { type: Number, default: 0 },
});

const LAYERS = [0, 1, 2, 3, 4];
const root = ref(null);
const armed = ref(false);
const drawn = ref(false);
const live = ref(false);

let observer;
let liveObserver;

onMounted(() => {
  const el = root.value;
  if (!el || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  liveObserver = new IntersectionObserver(([entry]) => {
    live.value = entry.isIntersecting;
  });
  liveObserver.observe(el);

  // Already on screen at mount: keep it drawn rather than flash it away.
  if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;

  armed.value = true;
  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      drawn.value = true;
      observer.disconnect();
    },
    { threshold: 0.5 },
  );
  observer.observe(el);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  liveObserver?.disconnect();
});
</script>

<template>
  <svg
    ref="root"
    class="fact-art"
    :class="[
      `fact-art--${props.kind}`,
      { 'is-armed': armed, 'is-drawn': drawn, 'is-live': live },
    ]"
    :style="{ '--fa-cell': props.index }"
    viewBox="0 0 132 80"
    fill="none"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <!-- s1: five service lines as a stack of isometric planes -->
    <g v-if="kind === 's1'">
      <path
        v-for="i in LAYERS"
        :key="i"
        class="fa-draw fa-layer"
        :class="{ 'fa-layer--top': i === 0 }"
        :style="{ '--i': i, '--d': 4 - i }"
        pathLength="1"
        :d="`M66 ${8 + i * 9} 112 ${25 + i * 9} 66 ${42 + i * 9} 20 ${25 + i * 9}Z`"
      />
      <circle class="fa-pop fa-dot" style="--d: 6" cx="66" cy="25" r="2.5" />
    </g>

    <!-- s2: three overlapping speech bubbles, one per language -->
    <g v-else-if="kind === 's2'">
      <g class="fa-bubble" style="--b: 0">
        <path class="fa-draw fa-ghost" style="--d: 0" pathLength="1" d="M16 14h40a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8H30l-8 7v-7h-6a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8Z" />
        <path class="fa-draw fa-line" style="--d: 3" pathLength="1" d="M18 25h26M18 33h18" />
      </g>
      <g class="fa-bubble" style="--b: 2">
        <path class="fa-draw fa-ghost" style="--d: 1" pathLength="1" d="M80 30h36a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8h-4v7l-8-7H80a8 8 0 0 1-8-8V38a8 8 0 0 1 8-8Z" />
        <path class="fa-draw fa-line" style="--d: 4" pathLength="1" d="M82 40h30M82 48h16" />
      </g>
      <g class="fa-bubble fa-bubble--main" style="--b: 1">
        <path class="fa-draw fa-main" style="--d: 2" pathLength="1" d="M46 22h40a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8H72l-8 8v-8H46a8 8 0 0 1-8-8V30a8 8 0 0 1 8-8Z" />
        <path class="fa-draw fa-accent-line fa-type" style="--d: 5" pathLength="1" d="M48 33h30" />
        <path class="fa-draw fa-accent-line fa-type fa-type--2" style="--d: 5.4" pathLength="1" d="M48 41h20" />
      </g>
    </g>

    <!-- s3: a code window whose lines stack like the framework layers -->
    <g v-else-if="kind === 's3'">
      <rect class="fa-draw fa-ghost" style="--d: 0" pathLength="1" x="10" y="8" width="112" height="64" rx="9" />
      <path class="fa-draw fa-line" style="--d: 2" pathLength="1" d="M10 21h112" />
      <circle class="fa-pop fa-pip" style="--d: 3" cx="19" cy="14.5" r="1.6" />
      <circle class="fa-pop fa-pip" style="--d: 3.4" cx="25" cy="14.5" r="1.6" />
      <circle class="fa-pop fa-pip" style="--d: 3.8" cx="31" cy="14.5" r="1.6" />
      <path class="fa-draw fa-accent-line" style="--d: 3" pathLength="1" d="m24 34-6 5 6 5" />
      <path class="fa-draw fa-code fa-code--1" style="--d: 4" pathLength="1" d="M32 32h28" />
      <path class="fa-draw fa-code fa-code--2" style="--d: 4.6" pathLength="1" d="M38 40h44" />
      <path class="fa-draw fa-code fa-code--3" style="--d: 5.2" pathLength="1" d="M38 48h22" />
      <path class="fa-draw fa-code fa-code--4" style="--d: 5.8" pathLength="1" d="M32 56h36" />
      <path class="fa-pop fa-caret" style="--d: 7" d="M73 52v8" />
      <path class="fa-draw fa-line" style="--d: 5" pathLength="1" d="M90 32h18M96 48h12" />
    </g>

    <!-- s4: build (dashed) → launch → a steady pulse that keeps going -->
    <g v-else-if="kind === 's4'">
      <path class="fa-pop fa-line fa-dash" style="--d: 0" d="M8 52h30" />
      <path class="fa-draw fa-ghost" style="--d: 1" pathLength="1" d="M44 58V22" />
      <path class="fa-draw fa-flag" style="--d: 2" pathLength="1" d="M44 22h16l-4 6 4 6H44" />
      <path class="fa-draw fa-pulse" style="--d: 3" pathLength="1" d="M44 52h14l5-14 7 26 6-18 4 6h18l4-8 5 14 3-6h14" />
      <path class="fa-pop fa-spark" style="--d: 8" pathLength="1" d="M44 52h14l5-14 7 26 6-18 4 6h18l4-8 5 14 3-6h14" />
      <circle class="fa-pop fa-ring" style="--d: 8" cx="124" cy="52" r="3" />
      <circle class="fa-pop fa-beat" style="--d: 8" cx="124" cy="52" r="3" />
    </g>
  </svg>
</template>

<!--
  Not scoped on purpose: Vue's scoped `:global(.parent:hover) .child` compiles
  to just `.parent:hover`, which made the old hover styles hit the whole fact
  cell. Every class here is `fa-` / `fact-art` prefixed, so nothing leaks.
-->
<style>
/* registered so the hover fill change can ease instead of snapping */
@property --fa-fill {
  syntax: "<number>";
  inherits: true;
  initial-value: 0.12;
}

.fact-art {
  display: block;
  width: 100%;
  max-width: 10rem;
  height: auto;
  overflow: visible;
  --fa-fg: rgba(var(--c-fg-rgb), calc(0.4 * var(--c-line-k, 1)));
  --fa-ease: cubic-bezier(0.16, 1, 0.3, 1);
  --fa-step: 0.09s;
  --fa-fill: 0.12;
  transition:
    transform 0.6s var(--fa-ease),
    --fa-fill 0.5s var(--fa-ease);
}

.fact-art .fa-ghost,
.fact-art .fa-line {
  stroke: var(--fa-fg);
  stroke-width: 1.5;
}
.fact-art .fa-ghost {
  fill: rgba(var(--c-fg-rgb), 0.03);
}
.fact-art .fa-main,
.fact-art .fa-flag {
  stroke: var(--c-accent);
  stroke-width: 1.5;
  fill: rgba(var(--c-accent-rgb), var(--fa-fill));
}
.fact-art .fa-accent-line,
.fact-art .fa-pulse,
.fact-art .fa-caret {
  stroke: var(--c-accent);
  stroke-width: 1.75;
}
.fact-art .fa-pip {
  fill: var(--fa-fg);
}

/* s1 layers */
.fact-art .fa-layer {
  stroke: var(--c-accent);
  stroke-width: 1.5;
  fill: rgba(var(--c-accent-rgb), 0.05);
  opacity: calc(1 - var(--i) * 0.16);
}
.fact-art .fa-layer--top {
  fill: rgba(var(--c-accent-rgb), calc(var(--fa-fill) + 0.04));
}
.fact-art .fa-dot,
.fact-art .fa-beat {
  fill: var(--c-accent);
}

/* s3 code */
.fact-art .fa-code {
  stroke: rgba(var(--c-accent-rgb), 0.55);
  stroke-width: 3;
}
.fact-art .fa-code--2 {
  stroke: var(--c-accent);
}
.fact-art .fa-code--3 {
  stroke: rgba(var(--c-accent-rgb), 0.32);
}

/* s4 */
.fact-art .fa-dash {
  stroke-dasharray: 2 5;
}

/* ── Draw-on: armed (hidden) → drawn. Default state is fully drawn. ── */
.fact-art.is-armed .fa-draw {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  fill-opacity: 0;
}
.fact-art.is-armed .fa-pop {
  opacity: 0;
}
.fact-art.is-armed.is-drawn .fa-draw {
  stroke-dashoffset: 0;
  fill-opacity: 1;
  transition:
    stroke-dashoffset 0.9s var(--fa-ease),
    fill-opacity 0.6s var(--fa-ease);
  transition-delay:
    calc(var(--fa-cell) * 0.14s + var(--d, 0) * var(--fa-step)),
    calc(var(--fa-cell) * 0.14s + var(--d, 0) * var(--fa-step) + 0.45s);
}
.fact-art.is-armed.is-drawn .fa-pop {
  opacity: 1;
  transition: opacity 0.5s var(--fa-ease);
  transition-delay: calc(var(--fa-cell) * 0.14s + var(--d, 0) * var(--fa-step));
}

/* ── Idle loops: start once the draw has finished, pause off screen. ── */
@media (prefers-reduced-motion: no-preference) {
  .fact-art {
    /* the draw ends ~1.4s after this cell's stagger slot */
    --fa-loop-delay: calc(var(--fa-cell) * 0.14s + 1.6s);
  }
  .fact-art .fa-layer,
  .fact-art .fa-dot,
  .fact-art .fa-bubble,
  .fact-art .fa-type,
  .fact-art .fa-caret,
  .fact-art .fa-code--2,
  .fact-art .fa-spark,
  .fact-art .fa-ring,
  .fact-art .fa-beat {
    animation-delay: var(--fa-loop-delay);
  }

  /* s1: the stack breathes, planes spread apart and settle back */
  .fact-art:not(.is-armed) .fa-layer,
  .fact-art.is-drawn .fa-layer {
    animation-name: fa-breathe;
    animation-duration: 4.8s;
    animation-timing-function: ease-in-out;
    animation-iteration-count: infinite;
  }
  .fact-art .fa-dot {
    transform-box: fill-box;
    transform-origin: center;
  }
  .fact-art:not(.is-armed) .fa-dot,
  .fact-art.is-drawn .fa-dot {
    animation: fa-dot 4.8s ease-in-out infinite;
    animation-delay: var(--fa-loop-delay);
  }

  /* s2: three voices float out of phase; the main one keeps typing */
  .fact-art:not(.is-armed) .fa-bubble,
  .fact-art.is-drawn .fa-bubble {
    animation: fa-float 5.4s ease-in-out infinite;
    animation-delay: calc(var(--fa-loop-delay) + var(--b) * -1.8s);
  }
  .fact-art:not(.is-armed) .fa-type,
  .fact-art.is-drawn .fa-type {
    stroke-dasharray: 1;
    animation: fa-retype 5.4s var(--fa-ease) infinite;
    animation-delay: calc(var(--fa-loop-delay) + 1.2s);
  }
  .fact-art:not(.is-armed) .fa-type--2,
  .fact-art.is-drawn .fa-type--2 {
    animation-delay: calc(var(--fa-loop-delay) + 1.5s);
  }

  /* s3: caret blinks, the highlighted line is rewritten */
  .fact-art:not(.is-armed) .fa-caret,
  .fact-art.is-drawn .fa-caret {
    animation: fa-blink 1.1s steps(1, end) infinite;
    animation-delay: var(--fa-loop-delay);
  }
  .fact-art:not(.is-armed) .fa-code--2,
  .fact-art.is-drawn .fa-code--2 {
    stroke-dasharray: 1;
    animation: fa-retype 4.4s var(--fa-ease) infinite;
    animation-delay: calc(var(--fa-loop-delay) + 0.6s);
  }

  /* s4: a spark runs along the pulse, the end point pings */
  .fact-art .fa-spark {
    stroke: var(--c-accent);
    stroke-width: 2.5;
    stroke-dasharray: 0.08 1;
    stroke-dashoffset: 0.08;
    opacity: 0;
    filter: drop-shadow(0 0 3px rgba(var(--c-accent-rgb), 0.8));
  }
  .fact-art:not(.is-armed) .fa-spark,
  .fact-art.is-drawn .fa-spark {
    animation: fa-spark 2.6s cubic-bezier(0.45, 0, 0.55, 1) infinite backwards;
    animation-delay: var(--fa-loop-delay);
  }
  .fact-art .fa-ring {
    fill: none;
    stroke: var(--c-accent);
    stroke-width: 1.25;
    opacity: 0;
    transform-box: fill-box;
    transform-origin: center;
  }
  .fact-art:not(.is-armed) .fa-ring,
  .fact-art.is-drawn .fa-ring {
    animation: fa-ring 2.6s ease-out infinite backwards;
    animation-delay: calc(var(--fa-loop-delay) + 1.9s);
  }
  .fact-art .fa-beat {
    transform-box: fill-box;
    transform-origin: center;
  }
  .fact-art:not(.is-armed) .fa-beat,
  .fact-art.is-drawn .fa-beat {
    animation: fa-beat 2.6s ease-out infinite;
    animation-delay: calc(var(--fa-loop-delay) + 1.9s);
  }

  /* Last and doubled class: wins over the `animation` shorthands above,
     which would otherwise reset play-state to running off screen. */
  .fact-art.fact-art:not(.is-live) * {
    animation-play-state: paused;
  }
}

@keyframes fa-breathe {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(calc((var(--i) - 2) * 1.6px)); }
}
@keyframes fa-dot {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-3.2px) scale(1.25); }
}
@keyframes fa-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-2.5px); }
}
/* opacity hides the round cap that a zero-length dash still paints */
@keyframes fa-retype {
  0%, 55% { stroke-dashoffset: 0; opacity: 1; }
  68% { opacity: 1; }
  70%, 72% { stroke-dashoffset: 1; opacity: 0; }
  74% { opacity: 1; }
  92%, 100% { stroke-dashoffset: 0; opacity: 1; }
}
@keyframes fa-blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}
@keyframes fa-spark {
  0% { stroke-dashoffset: 0.08; opacity: 0; }
  8% { opacity: 1; }
  80% { opacity: 1; }
  100% { stroke-dashoffset: -1; opacity: 0; }
}
@keyframes fa-ring {
  0% { transform: scale(1); opacity: 0.8; }
  100% { transform: scale(3.2); opacity: 0; }
}
@keyframes fa-beat {
  0%, 100% { transform: scale(1); }
  12% { transform: scale(1.35); }
  30% { transform: scale(1); }
}

/* ── Hover: a small lift; the art's subject fills in. Eases both ways. ── */
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .habout__stat:hover .fact-art {
    transform: translateY(-3px);
    --fa-fill: 0.24;
  }
}
</style>
