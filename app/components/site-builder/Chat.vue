<script setup>
// "Edits in plain words": an example exchange with the builder, written out as
// real text. The first time the block is seen, the messages arrive in order.
const { t, tm, rt } = useI18n();

const points = computed(() => tm("siteBuilder.chat.points").map((point) => rt(point)));
const thread = computed(() => [
  { from: "you", text: t("siteBuilder.chat.ask") },
  { from: "builder", text: t("siteBuilder.chat.done"), undo: true },
  { from: "you", text: t("siteBuilder.chat.invent") },
  { from: "builder", text: t("siteBuilder.chat.refuse") },
]);

const chat = ref(null);
// waiting: messages are held back until the block scrolls in; arrived: they are in place.
const state = ref("arrived");
let observer = null;

onMounted(() => {
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!chat.value || calm || !("IntersectionObserver" in window)) return;
  // Already on screen (a reload half-way down the page): leave the messages where they are.
  if (chat.value.getBoundingClientRect().top < window.innerHeight) return;
  state.value = "waiting";
  observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    state.value = "arriving";
    observer.disconnect();
  }, { threshold: 0.2 });
  observer.observe(chat.value);
});

onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <section class="sb-inner sb-section sbc">
    <div>
      <h2 class="sb-title">{{ $t("siteBuilder.chat.title") }}</h2>
      <p class="sb-lead">{{ $t("siteBuilder.chat.text") }}</p>
      <ul class="sbc__points">
        <li v-for="point in points" :key="point">{{ point }}</li>
      </ul>
    </div>

    <figure ref="chat" class="sbc__chat" :class="`is-${state}`">
      <figcaption class="sbc__label">{{ $t("siteBuilder.chat.label") }}</figcaption>
      <ol class="sbc__thread">
        <li
          v-for="(message, index) in thread"
          :key="message.text"
          class="sbc__message"
          :class="`sbc__message--${message.from}`"
          :style="{ '--order': index }"
        >
          <span class="sbc__speaker">{{ $t(`siteBuilder.chat.${message.from}`) }}:</span>
          {{ message.text }}
          <span v-if="message.undo" class="sbc__undo" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 14 4 9l5-5" />
              <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
            </svg>
            {{ $t("siteBuilder.chat.undo") }}
          </span>
        </li>
      </ol>
    </figure>
  </section>
</template>

<style scoped>
.sbc {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 4rem;
  align-items: center;
}

.sbc__points {
  display: grid;
  gap: 0.875rem;
  max-width: 54ch;
  margin: 1.75rem 0 0;
  padding-left: 1.1rem;
  line-height: 1.55;
  color: var(--c-ink-1);
}

.sbc__points li::marker {
  color: var(--c-accent);
}

.sbc__chat {
  margin: 0;
  padding: 1.25rem;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
  border-radius: 1.5rem;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
}

.sbc__label {
  margin: 0 0 1rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--c-ink-2);
}

.sbc__thread {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.sbc__message {
  max-width: 86%;
  padding: 0.75rem 1rem;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.1 * var(--c-line-k)));
  border-radius: 1.125rem;
  line-height: 1.5;
  color: var(--c-ink);
}

.sbc__message--you {
  justify-self: end;
  border-color: rgba(var(--c-accent-rgb), 0.4);
  border-bottom-right-radius: 0.375rem;
  background: rgba(var(--c-accent-rgb), 0.12);
}

.sbc__message--builder {
  justify-self: start;
  border-bottom-left-radius: 0.375rem;
  background: rgba(var(--c-card2-rgb), calc(0.6 + var(--c-card-boost)));
}

/* Read out by screen readers, not drawn: the sides already show who speaks. */
.sbc__speaker {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.sbc__undo {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  width: fit-content;
  margin-top: 0.625rem;
  padding: 0.25rem 0.75rem 0.25rem 0.5rem;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.2 * var(--c-line-k)));
  border-radius: 999px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--c-ink-1);
}

.sbc__undo svg {
  width: 0.875rem;
  height: 0.875rem;
}

.sbc__chat.is-waiting .sbc__message {
  opacity: 0;
  transform: translateY(0.75rem);
}

.sbc__chat.is-arriving .sbc__message {
  transition: opacity 0.5s ease-out, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1);
  transition-delay: calc(var(--order) * 0.28s);
}

@media (max-width: 900px) {
  .sbc {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.5rem;
  }
}

@media (max-width: 480px) {
  .sbc__chat {
    padding: 1rem;
  }

  .sbc__message {
    max-width: 92%;
  }
}
</style>
