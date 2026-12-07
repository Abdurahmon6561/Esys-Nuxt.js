<script setup>
// Short "who we are" block between services and the work process: one
// paragraph and a link to /about. Kept server-rendered (no client-only
// wrappers) so the text is in the SSR HTML for crawlers.
</script>

<template>
  <section class="hstudio">
    <div class="hstudio__inner">
      <UiSectionHead :title="$t('homeStudio.title')" />

      <UiReveal class="hstudio__body">
        <p class="hstudio__p">{{ $t("homeStudio.text") }}</p>
      </UiReveal>

      <UiReveal class="hstudio__footer">
        <UiPillLink to="/about" :text="$t('homeStudio.link')" />
      </UiReveal>
    </div>
  </section>
</template>

<style scoped>
.hstudio {
  background: var(--color-ground, var(--c-ground));
  color: var(--color-text-primary, var(--c-ink));
}

.hstudio__inner {
  max-width: 900px;
  margin: 0 auto;
  padding: 6rem 1.5rem 0;
}

.hstudio__p {
  margin: 0;
  font-size: 1.0625rem;
  line-height: 1.75;
  color: var(--c-ink-2);
}

.hstudio__footer {
  display: flex;
  justify-content: center;
  margin-top: 2.5rem;
}

@media (max-width: 640px) {
  .hstudio__inner {
    padding: 4.5rem 1.5rem 0;
  }
}
</style>
