<script setup>
// The page's one demonstration: what an owner answered next to the site the
// builder made from it, on a stage in the colour of that site. Choosing an answer scrolls the phone to the section it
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
const WIDE = "(min-width: 1101px)"; // where the computer is shown, see the styles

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
const stage = computed(() => ({
  "--sbd-field": example.value.stage.field,
  "--sbd-ink": example.value.stage.ink,
  "--sbd-mark": example.value.stage.mark,
}));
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
  const parts = window.matchMedia(WIDE).matches ? [...PARTS, "desktop"] : PARTS;
  const loaded = await Promise.all(parts.map((part) => loadImage(exampleImage(id, part))));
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
  <div class="sbd" :class="{ 'is-live': live }" :style="stage" @pointerdown="stopTour" @keydown="stopTour">
    <div class="sbd__head">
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

    </div>

    <div class="sbd__body">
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
        <p v-if="failed" class="sbd__small sbd__small--failed" role="status">{{ t("siteBuilder.demo.failed") }}</p>
      </div>

      <figure :id="`${uid}-phone`" ref="phone" class="sbd__show">
        <div class="sbd__window" :class="{ 'is-busy': busy }">
          <p class="sbd__address" aria-hidden="true">{{ example.address }}</p>
          <div :key="example.id" class="sbd__view" :class="{ 'is-redrawn': redrawn }">
            <!-- Lazy, so that a narrow screen, where the window is hidden, does not load it. -->
            <img
              :src="exampleImage(example.id, 'desktop')"
              alt=""
              width="1280"
              height="860"
              loading="lazy"
              decoding="async"
            >
          </div>
        </div>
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
        <figcaption class="sbd__caption">{{ t("siteBuilder.demo.result") }}</figcaption>
      </figure>
    </div>
    </div>
</template>

<style scoped>
/* The stage wears the colour of the site it shows, so nothing here follows the page theme. */
.sbd {
  --sbd-soft: color-mix(in srgb, var(--sbd-ink) 82%, var(--sbd-field));
  --sbd-line: color-mix(in srgb, var(--sbd-ink) 32%, transparent);
  --sbd-paper: #ffffff;
  --sbd-paper-ink: #10151f;
  --sbd-paper-soft: #4a5468;
  --sbd-shade: rgba(5, 5, 26, 0.56);
  --sbd-bezel: #0b0d12;
  --sbd-drop: 0 1.75rem 3rem -1rem rgba(6, 8, 16, 0.5);
  --sbd-ease: cubic-bezier(0.16, 1, 0.3, 1);

  box-sizing: border-box;
  width: min(100% - 3rem, 84rem);
  margin-inline: auto;
  padding: 1.5rem 2rem 2.25rem;
  border-radius: 2rem;
  background: var(--sbd-field);
  color: var(--sbd-ink);
  transition: background-color 0.6s var(--sbd-ease), color 0.3s ease;
}

.sbd__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 2rem;
}

.sbd__small {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--sbd-soft);
  text-wrap: pretty;
}

.sbd__small--failed {
  padding: 0.75rem 1rem;
  color: var(--sbd-ink);
  font-weight: 600;
}

/* Examples */
.sbd__tabs {
  display: flex;
  gap: 0.25rem;
  margin-left: -1rem;
}

.sbd__tab {
  min-width: 0;
  min-height: 2.75rem;
  padding: 0.5rem 1rem;
  border: 0;
  border-radius: 999px;
  background: none;
  color: var(--sbd-soft);
  font: inherit;
  font-size: 0.9375rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.sbd__tab:hover {
  color: var(--sbd-ink);
  background: color-mix(in srgb, var(--sbd-ink) 10%, transparent);
}

.sbd__tab.is-selected {
  background: var(--sbd-ink);
  color: var(--sbd-field);
}

.sbd__tab:focus-visible,
.sbd__row:focus-visible,
.sbd__step:focus-visible {
  outline: 2px solid var(--sbd-ink);
  outline-offset: 2px;
}

.sbd__body {
  display: grid;
  grid-template-columns: minmax(0, 19rem) minmax(0, 1fr);
  gap: 2.5rem;
  align-items: center;
  margin-top: 1.5rem;
}

/* Answers: the chosen one lies on paper in full, the others keep to one line */
.sbd__brief {
  align-self: start;
  min-width: 0;
}

.sbd__title,
.sbd__hint {
  margin: 0;
  line-height: 1.45;
}

.sbd__title {
  font-size: 1.125rem;
  font-weight: 600;
}

.sbd__hint {
  margin-top: 0.25rem;
  font-size: 0.875rem;
  color: var(--sbd-soft);
}

.sbd__rows {
  display: grid;
  gap: 0.25rem;
  margin: 1rem -1rem 0;
  padding: 0;
  list-style: none;
}

.sbd__rows li {
  min-width: 0;
}

.sbd__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 0.125rem;
  width: 100%;
  min-height: 2.75rem;
  padding: 0.625rem 1rem;
  border: 0;
  border-radius: 1rem;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.sbd__row:hover {
  background: color-mix(in srgb, var(--sbd-ink) 10%, transparent);
}

.sbd__question {
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--sbd-soft);
}

.sbd__answer {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.125rem;
  min-width: 0;
  font-size: 0.9375rem;
  font-weight: 500;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.sbd.is-live .sbd__row:not(.is-active) .sbd__answer span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sbd.is-live .sbd__row:not(.is-active) .sbd__answer span + span {
  display: none;
}

.sbd.is-live .sbd__row.is-active {
  padding-block: 0.875rem;
  background: var(--sbd-paper);
  color: var(--sbd-paper-ink);
  box-shadow: 0 1rem 1.75rem -1rem rgba(6, 8, 16, 0.45);
}

.sbd.is-live .sbd__row.is-active .sbd__question {
  color: var(--sbd-paper-soft);
}

.sbd__stepper {
  display: none;
}

/* The site on a computer, and on the phone in front of it */
.sbd__show {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  min-width: 0;
  margin: 0;
}

.sbd__window {
  margin-bottom: 1.5rem;
  overflow: hidden;
  border-radius: 0.875rem;
  background: var(--sbd-bezel);
  box-shadow: var(--sbd-drop);
}

.sbd__address {
  margin: 0;
  padding: 0.5rem 1rem;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: #c9ced8;
}

.sbd__view {
  aspect-ratio: 1280 / 860;
  overflow: hidden;
  background: #fff;
}

.sbd__view img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
  transition: opacity 0.2s ease 0.15s;
}

.sbd__device {
  position: relative;
  width: clamp(14rem, 17.5vw, 15.5rem);
  margin-left: -5rem;
  padding: 0.4375rem;
  border-radius: 2.125rem;
  background: var(--sbd-bezel);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16), var(--sbd-drop);
}

.sbd__caption {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.sbd__screen {
  position: relative;
  aspect-ratio: 360 / 760;
  overflow: hidden;
  border-radius: 1.6875rem;
  background: #fff;
  isolation: isolate;
}

.sbd__site {
  position: absolute;
  inset: 0;
  transition: opacity 0.2s ease 0.15s;
}

/* The next example is loading: the current one steps back until it arrives. */
.sbd__screen.is-busy .sbd__site,
.sbd__window.is-busy img {
  opacity: 0.55;
}

.is-redrawn {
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

/* The computer needs room: below this the phone alone shows the site. Keep in step with WIDE. */
@media (max-width: 1100px) {
  .sbd__window {
    display: none;
  }

  .sbd__show {
    grid-template-columns: auto;
    justify-content: center;
  }

  .sbd__device {
    width: 16.5rem;
    margin-left: 0;
  }

  .sbd__body {
    grid-template-columns: minmax(0, 1fr) auto;
  }
}

@media (max-width: 640px) {
  .sbd {
    width: calc(100% - 1.5rem);
    padding: 1rem 1rem 1.75rem;
    border-radius: 1.5rem;
  }

  /* Two by two, so all four are in view */
  .sbd__tabs {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: 100%;
    margin-left: 0;
  }

  .sbd__small {
    padding-inline: 0.25rem;
  }

  .sbd__body {
    grid-template-columns: minmax(0, 1fr);
    gap: 1.25rem;
    margin-top: 1rem;
  }

  .sbd__title,
  .sbd__hint {
    padding-inline: 0.25rem;
  }

  .sbd__rows {
    margin: 0.75rem 0 0;
  }

  /* With scripts running: one answer at a time, and the space of the longest
     one is kept so the phone does not jump. Without them every answer stays open. */
  .sbd.is-live .sbd__row {
    min-height: 8.5rem;
  }

  .sbd.is-live .sbd__row:not(.is-active) {
    display: none;
  }

  .sbd.is-live .sbd__stepper {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-top: 0.75rem;
  }

  .sbd__step {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border: 1px solid var(--sbd-line);
    border-radius: 50%;
    background: none;
    color: var(--sbd-ink);
    cursor: pointer;
  }

  .sbd__step:active {
    background: color-mix(in srgb, var(--sbd-ink) 14%, transparent);
  }

  .sbd__step svg {
    width: 1.25rem;
    height: 1.25rem;
  }

  .sbd__count {
    font-size: 0.8125rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .sbd__device {
    width: min(70vw, 16.5rem);
  }
}

@media (prefers-reduced-motion: reduce) {
  .sbd,
  .sbd__tab,
  .sbd__row,
  .sbd__site,
  .sbd__view img,
  .sbd__page {
    transition: none;
  }

  .is-redrawn,
  .sbd__focus {
    animation: none;
  }
}
</style>
