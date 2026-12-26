<script setup>
// The page's one demonstration: what an owner answered next to the site the
// builder made from it. Choosing an answer scrolls the phone to the section it
// became and dims the rest. The server renders the first example complete;
// scripts add the opening tour, the hover preview and the other examples.
// On a narrow screen the answers are shown one at a time with a stepper, so
// the answer and the phone stay on screen together.
import {
  SITE_BUILDER_EXAMPLES,
  defaultExample,
  exampleImage,
  formatPrice,
  sectionView,
} from "~/utils/siteBuilderExamples";

// The tour starts once the phone is on screen and is back at the first answer
// within five seconds, so it needs no pause control.
const TOUR_DELAY = 400;
const TOUR_STEP = 950;
const SERVICES_SHOWN = 3;
const PARTS = ["page", "top", "bar"];

const { t, locale } = useI18n();
const uid = useId();
const phone = ref(null);
const tabs = ref([]);

// A visitor reading Uzbek starts with the site that is in Uzbek.
const first = defaultExample(locale.value);
const selected = ref(first); // the tab the visitor chose
const shown = ref(first); // the example on screen; follows `selected` once its images have loaded
const active = ref(0); // the answer the phone is turned to
const lit = ref(false); // that answer and its section are highlighted (not while the demo rests)
const redrawn = ref(false); // an example was switched: its site draws itself in
const failed = ref(false); // the chosen example did not load
const live = ref(false); // scripts run: a narrow screen may fold the answers into the stepper
const spoken = ref(false); // the visitor steps through answers: screen readers hear the new one

const example = computed(() => SITE_BUILDER_EXAMPLES[shown.value]);
const busy = computed(() => selected.value !== shown.value);

const title = computed(() => {
  const { name, lang } = example.value;
  const owner = t("siteBuilder.demo.brief", { name });
  return lang === locale.value ? owner : `${owner}, ${t(`siteBuilder.demo.language.${lang}`)}`;
});

const answerLines = (row) => {
  if (row.key === "added") return [t("siteBuilder.demo.added")];
  if (!row.services) return row.text;
  const lines = row.services.slice(0, SERVICES_SHOWN).map(([name, price, from]) => {
    if (!price) return name;
    const amount = formatPrice(price);
    return `${name} — ${from ? t("siteBuilder.demo.from", { price: amount }) : amount}`;
  });
  const rest = row.services.length - SERVICES_SHOWN;
  return rest > 0 ? [...lines, t("siteBuilder.demo.more", { n: rest })] : lines;
};

const rows = computed(() =>
  example.value.rows.map((row) => ({
    key: row.key,
    question: t(`siteBuilder.demo.questions.${row.key}`),
    lines: answerLines(row),
    // What the builder added is described in the page language, not the owner's.
    lang: row.key === "added" ? undefined : example.value.lang,
    view: sectionView(example.value, row.target),
  })),
);
const view = computed(() => rows.value[active.value].view);
const percent = (share) => `${(share * 100).toFixed(2)}%`;

let timers = [];
let observer = null;
let touched = false;
let request = 0;
let warmed = false;

const stopTour = () => {
  touched = true;
  timers.forEach(clearTimeout);
  timers = [];
};

const startTour = () => {
  const count = rows.value.length;
  for (let step = 1; step <= count; step++) {
    timers.push(setTimeout(() => {
      active.value = step % count;
      lit.value = step < count; // the last step returns to the top and rests
    }, TOUR_DELAY + (step - 1) * TOUR_STEP));
  }
};

const pick = (index) => {
  stopTour();
  active.value = index;
  lit.value = true;
};

const preview = (event, index) => {
  if (event.pointerType === "mouse") pick(index);
};

const move = (delta) => {
  const count = rows.value.length;
  spoken.value = true;
  pick((active.value + delta + count) % count);
};

const loadImage = (src) =>
  new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = src;
  });

const loadExample = async (id) => {
  const loaded = await Promise.all(PARTS.map((part) => loadImage(exampleImage(id, part))));
  return loaded.every(Boolean);
};

// A mouse over the examples is a likely click: fetch them ahead. Not on touch, where it costs mobile data.
const warmUp = (event) => {
  if (warmed || event.pointerType !== "mouse") return;
  warmed = true;
  SITE_BUILDER_EXAMPLES.forEach(({ id }) => loadExample(id));
};

const choose = async (index) => {
  stopTour();
  const mine = ++request;
  failed.value = false;
  selected.value = index;
  if (index === shown.value) return; // back to what is already on screen
  const loaded = await loadExample(SITE_BUILDER_EXAMPLES[index].id);
  if (mine !== request) return; // a later choice won
  if (!loaded) {
    selected.value = shown.value; // keep the example that works
    failed.value = true;
    return;
  }
  redrawn.value = true;
  lit.value = false;
  active.value = 0;
  shown.value = index;
};

const onTabKey = (event, index) => {
  const last = SITE_BUILDER_EXAMPLES.length - 1;
  const next = {
    ArrowRight: index === last ? 0 : index + 1,
    ArrowLeft: index === 0 ? last : index - 1,
    Home: 0,
    End: last,
  }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  tabs.value[next]?.focus();
  choose(next);
};

onMounted(() => {
  live.value = true;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!phone.value || calm || !("IntersectionObserver" in window)) return;
  observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    if (!touched) startTour();
  }, { threshold: 0.4 });
  observer.observe(phone.value);
});

onBeforeUnmount(() => {
  stopTour();
  observer?.disconnect();
});
</script>

<template>
  <div class="sbd" :class="{ 'is-live': live }" @pointerdown="stopTour" @keydown="stopTour">
    <div class="sbd__side">
      <div class="sbd__tabs" role="tablist" :aria-label="t('siteBuilder.demo.examples')" @pointerenter="warmUp">
        <button
          v-for="(item, index) in SITE_BUILDER_EXAMPLES"
          :id="`${uid}-tab-${index}`"
          :key="item.id"
          ref="tabs"
          type="button"
          role="tab"
          class="sbd__tab"
          :class="{ 'is-selected': index === selected }"
          :aria-selected="index === selected"
          :aria-controls="`${uid}-brief ${uid}-phone`"
          :tabindex="index === selected ? 0 : -1"
          @click="choose(index)"
          @keydown="onTabKey($event, index)"
        >
          {{ t(`siteBuilder.demo.types.${item.id}`) }}
        </button>
      </div>
      <p class="sbd__small">{{ t("siteBuilder.demo.disclosure") }}</p>

      <div
        :id="`${uid}-brief`"
        class="sbd__brief"
        role="tabpanel"
        :aria-labelledby="`${uid}-tab-${shown}`"
        :aria-busy="busy"
      >
        <p class="sbd__title">{{ title }}</p>
        <p class="sbd__hint">{{ t("siteBuilder.demo.hint") }}</p>
        <ol class="sbd__rows" :aria-live="spoken ? 'polite' : 'off'">
          <li v-for="(row, index) in rows" :key="`${example.id}-${row.key}`">
            <button
              type="button"
              class="sbd__row"
              :class="{ 'is-active': index === active, 'is-lit': lit && index === active }"
              :aria-pressed="lit && index === active"
              @click="pick(index)"
              @pointerenter="preview($event, index)"
            >
              <span class="sbd__question">{{ row.question }}</span>
              <span class="sbd__answer" :lang="row.lang">
                <span v-for="line in row.lines" :key="line">{{ line }}</span>
              </span>
            </button>
          </li>
        </ol>
        <div class="sbd__stepper">
          <button type="button" class="sbd__step" :aria-label="t('siteBuilder.demo.prev')" @click="move(-1)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <span class="sbd__count">{{ t("siteBuilder.demo.step", { n: active + 1, total: rows.length }) }}</span>
          <button type="button" class="sbd__step" :aria-label="t('siteBuilder.demo.next')" @click="move(1)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>
      <p v-if="failed" class="sbd__small sbd__small--failed" role="status">{{ t("siteBuilder.demo.failed") }}</p>
    </div>

    <figure :id="`${uid}-phone`" ref="phone" class="sbd__phone">
      <div class="sbd__device">
        <div class="sbd__screen" :class="{ 'is-busy': busy }">
          <div :key="example.id" class="sbd__site" :class="{ 'is-redrawn': redrawn }">
            <div class="sbd__page" :style="{ '--pan': view.pan.toFixed(4) }">
              <img
                :src="exampleImage(example.id, 'page')"
                :alt="t(`siteBuilder.demo.alt.${example.id}`)"
                :width="example.image.width"
                :height="example.image.height"
                decoding="async"
              >
              <!-- The section an answer became stays lit; the page above and below it dims. -->
              <span v-if="lit" :key="active" class="sbd__focus">
                <span class="sbd__shade" :style="{ top: 0, height: percent(view.top) }" />
                <span class="sbd__shade" :style="{ top: percent(view.top + view.size), bottom: 0 }" />
                <span class="sbd__ring" :style="{ top: percent(view.top), height: percent(view.size) }" />
              </span>
            </div>
            <img class="sbd__top" :src="exampleImage(example.id, 'top')" alt="" width="600" height="108" decoding="async">
            <img class="sbd__bar" :src="exampleImage(example.id, 'bar')" alt="" width="600" height="113" decoding="async">
          </div>
        </div>
      </div>
      <figcaption class="sbd__small">{{ t("siteBuilder.demo.result") }}</figcaption>
    </figure>
  </div>
</template>

<style scoped>
.sbd {
  /* Drawn over screenshots, so these three do not follow the page theme. */
  --sbd-mark: #46e6e1;
  --sbd-shade: rgba(5, 5, 26, 0.56);
  --sbd-bezel: #0c1226;
  --sbd-ease: cubic-bezier(0.16, 1, 0.3, 1);

  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1.5rem;
  align-items: center;
  min-width: 0;
}

.sbd__side {
  display: grid;
  gap: 0.75rem;
  min-width: 0;
}

.sbd__small {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--c-ink-2);
  text-wrap: pretty;
}

.sbd__small--failed {
  color: var(--c-danger);
}

/* Examples: two by two, so all four are in view at any width */
.sbd__tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
}

.sbd__tab {
  min-width: 0;
  min-height: 2.75rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.16 * var(--c-line-k)));
  border-radius: 999px;
  background: none;
  color: var(--c-ink-1);
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease;
}

.sbd__tab:hover {
  border-color: rgba(var(--c-fg-rgb), calc(0.34 * var(--c-line-k)));
  color: var(--c-strong);
}

.sbd__tab.is-selected {
  border-color: rgba(var(--c-accent-rgb), 0.7);
  background: rgba(var(--c-accent-rgb), 0.12);
  color: var(--c-strong);
}

.sbd__tab:focus-visible,
.sbd__row:focus-visible,
.sbd__step:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 2px;
}

/* Answers */
.sbd__brief {
  min-width: 0;
  padding: 0.5rem;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
  border-radius: 1.25rem;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
}

.sbd__title,
.sbd__hint {
  margin: 0;
  padding-inline: 0.875rem;
  font-size: 0.8125rem;
  line-height: 1.45;
}

.sbd__title {
  padding-top: 0.625rem;
  font-weight: 600;
  color: var(--c-ink);
}

.sbd__hint {
  padding-block: 0.125rem 0.625rem;
  color: var(--c-ink-2);
}

.sbd__rows {
  display: grid;
  gap: 0.125rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sbd__row {
  display: grid;
  align-content: start;
  gap: 0.25rem;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.625rem 0.875rem;
  border: 1px solid transparent;
  border-radius: 0.875rem;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.sbd__row:hover {
  background: rgba(var(--c-fg-rgb), 0.04);
}

.sbd__row.is-lit {
  border-color: rgba(var(--c-accent-rgb), 0.5);
  background: rgba(var(--c-accent-rgb), 0.1);
}

.sbd__question {
  font-size: 0.8125rem;
  line-height: 1.35;
  color: var(--c-ink-2);
  transition: color 0.2s ease;
}

.sbd__row.is-lit .sbd__question {
  color: var(--c-accent);
}

.sbd__answer {
  display: grid;
  gap: 0.125rem;
  font-size: 0.9375rem;
  font-weight: 500;
  line-height: 1.4;
  color: var(--c-ink);
  overflow-wrap: anywhere;
}

.sbd__stepper {
  display: none;
}

/* Phone */
.sbd__phone {
  display: grid;
  justify-items: center;
  gap: 0.875rem;
  margin: 0;
}

.sbd__device {
  width: clamp(15rem, 21vw, 17rem);
  padding: 0.5rem;
  border-radius: 2.25rem;
  background: var(--sbd-bezel);
  box-shadow:
    0 0 0 1px rgba(var(--c-fg-rgb), calc(0.16 * var(--c-line-k))),
    0 2.5rem 3.5rem -2rem rgba(var(--c-shadow-rgb), calc(0.8 * var(--c-shadow-k)));
}

.sbd__screen {
  position: relative;
  aspect-ratio: 360 / 760;
  overflow: hidden;
  border-radius: 1.75rem;
  background: #fff;
  isolation: isolate;
}

.sbd__site {
  position: absolute;
  inset: 0;
  transition: opacity 0.2s ease 0.15s;
}

/* The next example is loading: the current one steps back until it arrives. */
.sbd__screen.is-busy .sbd__site {
  opacity: 0.55;
}

.sbd__site.is-redrawn {
  animation: sbd-draw 0.7s var(--sbd-ease) both;
}

/* Starts under the pinned header (65 of 760) and moves by shares of its own height. */
.sbd__page {
  position: absolute;
  inset: 8.553% 0 auto;
  transform: translateY(calc(var(--pan) * -100%));
  transition: transform 0.65s var(--sbd-ease);
}

.sbd__page img,
.sbd__top,
.sbd__bar {
  display: block;
  width: 100%;
  height: auto;
}

.sbd__top,
.sbd__bar {
  position: absolute;
  left: 0;
  z-index: 1;
}

.sbd__top {
  top: 0;
}

.sbd__bar {
  bottom: 0;
}

.sbd__focus {
  position: absolute;
  inset: 0;
  pointer-events: none;
  animation: sbd-light 0.3s ease-out 0.15s both;
}

.sbd__shade,
.sbd__ring {
  position: absolute;
  left: 0;
  right: 0;
}

.sbd__shade {
  background: var(--sbd-shade);
}

.sbd__ring {
  box-shadow: inset 0 0 0 2px var(--sbd-mark);
}

@keyframes sbd-draw {
  from {
    clip-path: inset(0 0 100% 0);
  }
  to {
    clip-path: inset(0 0 0 0);
  }
}

@keyframes sbd-light {
  from {
    opacity: 0;
  }
}

@media (max-width: 640px) {
  .sbd {
    grid-template-columns: minmax(0, 1fr);
  }

  /* With scripts running: one answer at a time, and the space of the longest
     one is kept so the phone does not jump. Without them every answer stays open. */
  .sbd.is-live .sbd__row {
    min-height: 8.75rem;
  }

  .sbd.is-live .sbd__row:not(.is-active) {
    display: none;
  }

  .sbd.is-live .sbd__row.is-lit,
  .sbd.is-live .sbd__row:hover {
    border-color: transparent;
    background: none;
  }

  .sbd.is-live .sbd__row .sbd__question {
    color: var(--c-accent);
  }

  .sbd.is-live .sbd__stepper {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0 0.375rem 0.25rem;
  }

  .sbd__step {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border: 1px solid rgba(var(--c-fg-rgb), calc(0.16 * var(--c-line-k)));
    border-radius: 50%;
    background: none;
    color: var(--c-ink);
    cursor: pointer;
  }

  .sbd__step:active {
    background: rgba(var(--c-accent-rgb), 0.14);
  }

  .sbd__step svg {
    width: 1.25rem;
    height: 1.25rem;
  }

  .sbd__count {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--c-ink-2);
    font-variant-numeric: tabular-nums;
  }

  .sbd__device {
    width: min(70vw, 16.5rem);
  }
}

@media (prefers-reduced-motion: reduce) {
  .sbd__tab,
  .sbd__row,
  .sbd__question,
  .sbd__site,
  .sbd__page {
    transition: none;
  }

  .sbd__site.is-redrawn,
  .sbd__focus {
    animation: none;
  }
}
</style>
