<script setup>
const { portfolioApi } = useApiService();
const { locale } = useI18n();
const localePath = useLocalePath();
// Featured cases (is_main, max 6) first. With fewer than 3 featured the block
// is topped up from the full catalogue so the bento grid never looks empty.
const MIN_ITEMS = 3;
const { data, pending, error } = await useAsyncData(
  "portfolios-featured",
  async () => {
    const featured = (await portfolioApi.getFeaturedPortfolios())?.data ?? [];
    if (featured.length >= MIN_ITEMS) return { featured, rest: [] };
    const all = (await portfolioApi.getPortfolios())?.data ?? [];
    const seen = new Set(featured.map((i) => i.alias));
    return { featured, rest: all.filter((i) => !seen.has(i.alias)) };
  },
  { watch: [locale] },
);
const hasFeatured = computed(() => (data.value?.featured?.length ?? 0) > 0);
const items = computed(() => {
  const featured = data.value?.featured ?? [];
  return featured.length >= MIN_ITEMS
    ? featured
    : [...featured, ...(data.value?.rest ?? [])].slice(0, MIN_ITEMS);
});
const failedImages = ref(new Set());
const imageFailed = (alias) => { failedImages.value = new Set([...failedImages.value, alias]); };
watch(locale, () => { failedImages.value = new Set(); });
const cardClass = (index) => ({ "card--featured": index === 0 });
const initials = (title) => title.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join("");
</script>

<template>
  <section class="portfolio" id="portfolio">
    <div class="portfolio__inner">
      <UiSectionHead
        :title="hasFeatured ? $t('portfolio.featured') : $t('portfolio.title')"
        :subtitle="hasFeatured ? $t('portfolio.featuredSubtitle') : $t('portfolio.subtitle')"
      />

      <p v-if="error" class="portfolio__error">{{ $t("portfolio.error") }}</p>

      <div v-else-if="pending" class="portfolio__grid">
        <div
          v-for="n in 3"
          :key="n"
          class="card card--skeleton"
          :class="cardClass(n - 1)"
        />
      </div>

      <p v-else-if="!items.length" class="portfolio__empty">
        {{ $t("portfolio.empty") }}
      </p>

      <div v-else class="portfolio__wrap">
        <div class="portfolio__grid">
          <NuxtLink
            v-for="(item, index) in items"
            :key="item.alias"
            :to="localePath(`/portfolio/${item.alias}`)"
            class="card"
            :class="cardClass(index)"
          >
            <div class="card__media">
              <div class="card__fallback" aria-hidden="true">
                <span class="card__monogram">{{ initials(item.title) }}</span>
                <span v-if="failedImages.has(item.alias) || !item.image" class="card__fallback-label">{{ $t('portfolio.openCase') }}</span>
              </div>
              <NuxtImg
                v-if="item.image && !failedImages.has(item.alias)"
                :src="item.image"
                :alt="item.image_alt || item.title"
                loading="eager"
                width="960"
                height="720"
                format="webp"
                sizes="sm:100vw md:66vw lg:800px"
                @error="imageFailed(item.alias)"
                class="card__img"
              />
            </div>
            <div class="card__content">
              <ul v-if="item.services?.length" class="card__tags">
                <li v-for="srv in item.services" :key="srv" class="tag">
                  {{ srv }}
                </li>
              </ul>
              <div class="card__top">
                <h3 class="card__title">{{ item.title }}</h3>
                <span class="card__arrow" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18">
                    <path
                      d="M5 12h14M13 6l6 6-6 6"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </span>
              </div>
              <div class="card__text-wrap">
                <p class="card__text">{{ plainText(item.short_text) }}</p>
              </div>
            </div>
          </NuxtLink>
        </div>

        <div class="portfolio__more">
          <UiArrowLink
            to="/portfolio"
            :text="$t('portfolio.all')"
            direction="forward"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.portfolio {
  scroll-margin-top: 5rem;
  position: relative;
  width: 100%;
  /* Pull up under the hero's bottom fade so the seam disappears */
  margin-top: -1px;
  padding: 6rem 1.5rem;
  background: var(--c-ground-paint);
  color: var(--c-ink);
}

.portfolio__inner {
  max-width: 1200px;
  margin: 0 auto;
}

.portfolio__error {
  text-align: center;
  color: var(--c-danger);
}

.portfolio__empty {
  padding: 4rem 0;
  text-align: center;
  color: var(--c-ink-1);
}

/* ---------- Bento grid ---------- */
.portfolio__grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1.5rem;
}

.portfolio__grid .card {
  min-height: 0;
}

@media (min-width: 900px) {
  .portfolio__grid {
    grid-template-columns: repeat(3, 1fr);
    grid-auto-rows: minmax(380px, auto);
    grid-auto-flow: dense;
  }
  .portfolio__grid .card {
    min-height: 0;
  }
  .card--featured {
    grid-column: span 2;
    grid-row: span 2;
  }
}

.portfolio__more {
  display: flex;
  justify-content: center;
  margin-top: 3rem;
}

/* ---------- Card: image-first ---------- */
.card {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--lt-surface, #0b1023);
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.08 * var(--c-line-k)));
  border-radius: 1.25rem;
  text-decoration: none;
  color: inherit;
  transition: border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease;
}

/* Cyan hairline sweep - signature accent on hover */
.card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  z-index: 3;
  width: 100%;
  height: 2px;
  transform: scaleX(0);
  transform-origin: left;
  background: linear-gradient(90deg, var(--c-accent), rgba(var(--c-accent-rgb), 0));
  transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}

.card:hover::before {
  transform: scaleX(1);
}

.card:hover {
  transform: translateY(-4px);
  border-color: rgba(var(--c-sky-rgb), calc(0.45 * var(--c-line-k)));
  box-shadow: 0 18px 40px -24px rgba(var(--c-deep-rgb), 0.6);
}

/* Keyboard navigation: visible ring + same lift as hover */
.card:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 3px;
  border-color: rgba(var(--c-sky-rgb), calc(0.45 * var(--c-line-k)));
}

.card__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

.card:hover .card__img {
  transform: scale(1.06);
}

/* Captions have their own opaque surface; artwork never sits behind text. */
.card__media {
  position: relative;
  flex: 1 0 180px;
  min-height: 180px;
  overflow: hidden;
}
@media (max-width: 899px) {
  .card__media { flex: none; aspect-ratio: 16 / 10; }
}

.card__fallback {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-items: flex-start;
  gap: 1rem;
  padding: 2rem;
  background: var(--lt-surface-2, #101d31);
  color: var(--c-sky);
}
.card__monogram { font-size: clamp(3rem, 7vw, 5rem); font-weight: 700; letter-spacing: -0.03em; }
.card__fallback-label { font-size: 0.875rem; }

/* ---------- Content ---------- */
.card__content {
  position: relative;
  z-index: 2;
  flex: 0 0 auto;
  background: var(--lt-surface, #0b1023);
  border-top: 1px solid rgba(var(--c-sky-rgb), calc(0.14 * var(--c-line-k)));
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  padding: 1.25rem;
}

.card--featured .card__content {
  padding: 2rem;
}

.card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.card__title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: -0.01em;
}

.card--featured .card__title {
  font-size: clamp(1.6rem, 2.4vw, 2rem);
}

.card__arrow {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border-radius: 999px;
  color: var(--c-sky);
  background: rgba(var(--c-deep-rgb), 0.28);
  border: 1px solid rgba(var(--c-deep-rgb), 0.4);
  transform: translate(4px, -2px);
  opacity: 1;
  transition: transform 0.3s ease, opacity 0.3s ease, background 0.3s ease;
}

.card:hover .card__arrow {
  transform: translate(0, 0);
  opacity: 1;
  background: rgba(var(--c-deep-rgb), 0.45);
}

.card__text {
  margin: 0;
  overflow: hidden;
  font-size: 0.9375rem;
  line-height: 1.5;
  color: var(--c-ink-1);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
}

.card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tag {
  padding: 0.3rem 0.75rem;
  font-size: 0.8125rem;
  color: var(--c-sky);
  background: var(--lt-chip, #142139);
  border: 1px solid rgba(var(--c-deep-rgb), 0.45);
  border-radius: 999px;
}

/* ---------- Skeleton: shimmer sweep, heights come from the bento grid ---------- */
.card--skeleton {
  background: linear-gradient(
    100deg,
    rgba(var(--c-fg-rgb), 0.04) 40%,
    rgba(var(--c-fg-rgb), 0.09) 50%,
    rgba(var(--c-fg-rgb), 0.04) 60%
  );
  background-size: 200% 100%;
  animation: portfolio-shimmer 1.4s ease infinite;
}

@keyframes portfolio-shimmer {
  to {
    background-position: -200% 0;
  }
}

/* ---------- Reduced motion ---------- */
@media (prefers-reduced-motion: reduce) {
  .card,
  .card__img,
  .card__arrow,
  .card::before {
    transition: none;
  }
  .card:hover {
    transform: none;
  }
  .card:hover .card__img {
    transform: none;
  }
  .card--skeleton {
    animation: none;
  }
}
</style>