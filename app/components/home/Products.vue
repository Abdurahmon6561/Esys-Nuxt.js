<script setup>
// The studio's own products. A live product links to its landing, one still in
// development to its early-access page here, or opens the contact modal.
import { PRODUCTS, productUrl } from "~/utils/products";

const { locale } = useI18n();
const localePath = useLocalePath();
const { open: openContact } = useContactModal();
const track = useTrackEvent();
// Layers of the card illustration lean toward the mouse (product-art.css).
const { onPointerMove, onPointerLeave } = usePointerShift();

const items = computed(() =>
  PRODUCTS.map((product) => ({
    ...product,
    href: productUrl(product.id, locale.value),
  })),
);
</script>

<template>
  <section class="hproducts">
    <div class="hproducts__inner">
      <UiSectionHead
        :title="$t('homeProducts.title')"
        :subtitle="$t('homeProducts.subtitle')"
      />

      <div class="hproducts__grid">
        <article
          v-for="item in items"
          :key="item.id"
          class="hproducts__card"
          @pointermove="onPointerMove"
          @pointerleave="onPointerLeave"
        >
          <div class="hproducts__art">
            <HomeProductArt :kind="item.id" />
          </div>
          <div class="hproducts__top">
            <h3 class="hproducts__name">
              {{ $t(`homeProducts.items.${item.id}.name`) }}
            </h3>
            <span
              class="hproducts__status"
              :class="`hproducts__status--${item.status}`"
            >
              {{ $t(`homeProducts.status.${item.status}`) }}
            </span>
          </div>
          <p class="hproducts__text">
            {{ $t(`homeProducts.items.${item.id}.text`) }}
          </p>
          <p class="hproducts__note">
            {{ $t(`homeProducts.items.${item.id}.note`) }}
          </p>
          <a
            v-if="item.href"
            :href="item.href"
            target="_blank"
            rel="noopener"
            class="hproducts__cta"
            @click="track('product_click', { product: item.id })"
          >
            {{ $t(`homeProducts.items.${item.id}.cta`) }}
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path
                d="M7 17 17 7M8 7h9v9"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </a>
          <NuxtLink
            v-else-if="item.page"
            :to="localePath(item.page)"
            class="hproducts__cta"
            @click="track('product_click', { product: item.id })"
          >
            {{ $t(`homeProducts.items.${item.id}.cta`) }}
          </NuxtLink>
          <button v-else type="button" class="hproducts__cta" @click="openContact">
            {{ $t(`homeProducts.items.${item.id}.cta`) }}
          </button>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hproducts {
  background: var(--color-ground, var(--c-ground));
  color: var(--color-text-primary, var(--c-ink));
}

.hproducts__inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 6rem 1.5rem 0;
}

.hproducts__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
}

@media (min-width: 801px) {
  .hproducts__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.hproducts__card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  padding: 2rem;
  overflow: hidden;
  border-radius: 1.25rem;
  background: rgba(var(--c-card-rgb), calc(0.38 + var(--c-card-boost)));
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
}

/* Full-bleed stage: the drawing runs to the card edges. Behind it, light
   rises from the bottom edge and a dot grid fades out toward the sides. */
.hproducts__art {
  position: relative;
  align-self: stretch;
  margin: -2rem -2rem 2rem;
  padding: 1.25rem 1.5rem 1rem;
  overflow: hidden;
  background:
    radial-gradient(85% 60% at 50% 108%, rgba(var(--c-accent-rgb), 0.16), transparent 72%),
    rgba(var(--c-deep-rgb), 0.12);
  border-bottom: 1px solid rgba(var(--c-fg-rgb), calc(0.08 * var(--c-line-k)));
}

.hproducts__art::before {
  content: "";
  position: absolute;
  inset: 0;
  background: radial-gradient(circle, rgba(var(--c-fg-rgb), 0.18) 1px, transparent 1.5px) center / 22px 22px;
  -webkit-mask-image: radial-gradient(80% 85% at 50% 45%, #000 15%, transparent 78%);
  mask-image: radial-gradient(80% 85% at 50% 45%, #000 15%, transparent 78%);
  pointer-events: none;
}

.hproducts__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
}

.hproducts__name {
  margin: 0;
  font-size: clamp(1.375rem, 1.2rem + 0.5vw, 1.625rem);
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--c-strong);
}

.hproducts__status {
  padding: 0.25rem 0.75rem;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.16 * var(--c-line-k)));
  border-radius: 999px;
  font-size: 0.8125rem;
  color: var(--c-ink-2);
}

.hproducts__status--live {
  border-color: rgba(var(--c-sky-rgb), calc(0.32 * var(--c-line-k)));
  color: var(--c-sky);
}

.hproducts__text {
  max-width: 52ch;
  margin: 1rem 0 1.25rem;
  line-height: 1.65;
  color: var(--c-ink-2);
  text-wrap: pretty;
}

.hproducts__note {
  margin: auto 0 1.5rem;
  font-weight: 600;
  color: var(--c-ink);
}

.hproducts__cta {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  padding: 0.625rem 1.5rem;
  border: 1px solid rgba(var(--c-ink-rgb), calc(0.4 * var(--c-line-k)));
  border-radius: 999px;
  background: none;
  font: inherit;
  font-weight: 600;
  color: var(--c-ink);
  text-decoration: none;
  cursor: pointer;
  transition: border-color 0.25s ease, background 0.25s ease;
}

.hproducts__cta:hover {
  border-color: var(--c-accent);
  background: rgba(var(--c-accent-rgb), 0.1);
}

.hproducts__cta:focus-visible {
  outline: 2px solid var(--c-accent);
  outline-offset: 3px;
}

@media (max-width: 640px) {
  .hproducts__card {
    padding: 1.5rem;
  }

  .hproducts__art {
    margin: -1.5rem -1.5rem 1.5rem;
    padding: 1rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hproducts__cta {
    transition: none;
  }
}
</style>
