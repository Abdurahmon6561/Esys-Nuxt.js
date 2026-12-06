<script setup>
const { reviewsApi } = useApiService();
const { locale } = useI18n();

// Refetches when locale changes - API returns content in the active language.
const { data, pending, error } = await useAsyncData(
  "reviews",
  () => reviewsApi.getReviews(),
  { watch: [locale] }
);

const items = computed(() => data.value?.data ?? []);

const expanded = ref(new Set());
const reviewId = useId();
const toggleReview = (index) => {
  const next = new Set(expanded.value);
  next.has(index) ? next.delete(index) : next.add(index);
  expanded.value = next;
};
watch(locale, () => { expanded.value = new Set(); });
const SKELETON_COUNT = 3;
const STAGGER_MS = 90;

const initials = (name) =>
  (name ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
</script>

<template>
  <section
    v-if="!error && (pending || items.length)"
    class="reviews"
    id="reviews"
  >
    <div class="reviews__inner">
      <UiSectionHead
        :title="$t('reviews.title')"
        :subtitle="$t('reviews.subtitle')"
      />

      <div v-if="pending" class="reviews__grid">
        <div v-for="n in SKELETON_COUNT" :key="n" class="reviews__skeleton" />
      </div>

      <div v-else class="reviews__grid">
        <UiReveal
          v-for="(item, index) in items"
          :key="`${item.name}-${index}`"
          :delay="index * STAGGER_MS"
        >
          <figure class="review">
            <svg
              class="review__mark"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                d="M10 7 6.5 17H3l2.8-10H10Zm11 0-3.5 10H14l2.8-10H21Z"
                fill="currentColor"
              />
            </svg>
            <div class="review__stars" aria-hidden="true">
              <svg
                v-for="s in 5"
                :key="s"
                viewBox="0 0 24 24"
                width="15"
                height="15"
              >
                <path
                  d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 18l-6 3.4 1.4-6.8L2.3 9.1l6.9-.8L12 2z"
                  fill="currentColor"
                />
              </svg>
            </div>
            <blockquote :id="`${reviewId}-${index}`" class="review__text" :class="{ 'review__text--collapsed': item.text?.length > 280 && !expanded.has(index) }">{{ item.text }}</blockquote>
            <button v-if="item.text?.length > 280" type="button" class="review__toggle" :aria-expanded="expanded.has(index)" :aria-controls="`${reviewId}-${index}`" @click="toggleReview(index)">
              {{ $t(expanded.has(index) ? 'reviews.readLess' : 'reviews.readMore') }}
            </button>
            <figcaption class="review__author">
              <img
                v-if="item.avatar"
                :src="item.avatar"
                :alt="item.name"
                class="review__avatar"
                loading="lazy"
              />
              <span v-else class="review__avatar review__avatar--fallback">
                {{ initials(item.name) }}
              </span>
              <span class="review__meta">
                <span class="review__name">{{ item.name }}</span>
                <span v-if="item.company" class="review__company">
                  {{ item.company }}
                </span>
              </span>
            </figcaption>
          </figure>
        </UiReveal>
      </div>
    </div>
  </section>
</template>

<style scoped>
.reviews {
  position: relative;
  width: 100%;
  padding: 6rem 1.5rem;
  background: var(--c-ground-paint);
  color: var(--c-ink);
}

.reviews__inner {
  max-width: 1200px;
  margin: 0 auto;
}

/* auto-fit + centered so 1–2 reviews don't leave the row lopsided */
.reviews__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 380px));
  justify-content: center;
  gap: 1.5rem;
  align-items: stretch;
}

.reviews__grid > * {
  min-width: 0;
}

/* ── Card ── */
.review {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  margin: 0;
  padding: 2rem;
  border-radius: 1.25rem;
  overflow: hidden;
  background: rgba(var(--lt-panel-rgb, 20, 28, 50), calc(0.45 + var(--c-card-boost)));
  border: 1px solid rgba(var(--c-sky-rgb), calc(0.12 * var(--c-line-k)));
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  transition: border-color 0.3s ease, transform 0.3s ease,
    box-shadow 0.3s ease;
}

/* Cyan hairline sweep - signature accent shared with portfolio cards */
.review::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 2px;
  transform: scaleX(0);
  transform-origin: left;
  background: linear-gradient(90deg, var(--c-accent), rgba(var(--c-accent-rgb), 0));
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}

.review:hover::before {
  transform: scaleX(1);
}

.review:hover {
  border-color: rgba(var(--c-sky-rgb), calc(0.3 * var(--c-line-k)));
  transform: translateY(-4px);
  box-shadow: 0 18px 40px -24px rgba(var(--c-deep-rgb), 0.5);
}

/* Oversized watermark quote - sits behind the text, top-right */
.review__mark {
  position: absolute;
  top: 1.25rem;
  right: 1.5rem;
  width: 4.5rem;
  height: 4.5rem;
  color: rgba(var(--c-sky-rgb), calc(0.08 + 0.92 * var(--c-text-lift)));
  pointer-events: none;
}

.review__stars {
  display: flex;
  gap: 0.2rem;
  margin-bottom: 1rem;
  color: var(--c-accent);
}

.review__stars svg {
  filter: drop-shadow(0 0 6px rgba(var(--c-accent-rgb), 0.35));
}

.review__text {
  position: relative;
  flex: 1;
  margin: 0 0 1.75rem;
  font-size: 1rem;
  line-height: 1.7;
  color: rgba(var(--c-ink-rgb), calc(0.9 + 0.1 * var(--c-text-lift)));
}

.review__author {
  display: flex;
  align-items: center;
  gap: 0.875rem;
}

.review__author {
  padding-top: 1.25rem;
  border-top: 1px solid rgba(var(--c-sky-rgb), calc(0.1 * var(--c-line-k)));
}

.review__avatar {
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 1px solid rgba(var(--c-sky-rgb), calc(0.35 * var(--c-line-k)));
  box-shadow: 0 0 0 3px rgba(var(--c-sky-rgb), 0.08);
}

.review__avatar--fallback {
  display: grid;
  place-items: center;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--c-on-fill);
  background: linear-gradient(135deg, var(--c-sky), var(--c-accent));
}

.review__meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.review__name {
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--c-strong);
}

.review__company {
  font-size: 0.8125rem;
  color: rgba(var(--c-ink-rgb), calc(0.55 + 0.45 * var(--c-text-lift)));
}

.review__text--collapsed {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 6;
  line-clamp: 6;
  overflow: hidden;
  flex: 0 0 auto;
}
.review__toggle {
  align-self: flex-start;
  min-height: 44px;
  margin: -1rem 0 1rem;
  padding: 0.5rem 0;
  border: 0;
  background: transparent;
  color: var(--c-sky);
  font: inherit;
  text-align: left;
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;
}
.review__toggle:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 4px; }
.review__toggle:hover { color: var(--c-strong); }

/* ── Skeleton ── */
.reviews__skeleton {
  height: 260px;
  border-radius: 1.25rem;
  background: linear-gradient(
    100deg,
    rgba(var(--c-fg-rgb), 0.04) 40%,
    rgba(var(--c-fg-rgb), 0.09) 50%,
    rgba(var(--c-fg-rgb), 0.04) 60%
  );
  background-size: 200% 100%;
  animation: reviews-shimmer 1.4s ease infinite;
}

@keyframes reviews-shimmer {
  to {
    background-position: -200% 0;
  }
}

@media (max-width: 960px) {
  .reviews__grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .reviews {
    padding: 4.5rem 1.5rem;
  }
  .reviews__grid {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .reviews__skeleton {
    animation: none;
  }
  .review,
  .review::before {
    transition: none;
  }
  .review:hover {
    transform: none;
  }
}
</style>
