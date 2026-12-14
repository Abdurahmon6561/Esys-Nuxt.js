<script setup>
// Legal document body shared by the current and archived version pages:
// header, version line, upcoming/archived notices, sanitized HTML, archive list.
const props = defineProps({
  slug: { type: String, required: true },
  doc: { type: Object, required: true },
  versions: { type: Array, default: () => [] },
  archived: { type: Boolean, default: false },
});

const { t, locale } = useI18n();

// Links keep the UI locale; the backend resolves the text (uz -> ru fallback).
const path = (version) => legalDocPath(locale.value, props.slug, version);
const currentPath = computed(() => path());

const today = new Date();
const isUpcomingDoc = computed(() => isFutureDate(props.doc.effective_at, today));
const metaLine = computed(() =>
  t(isUpcomingDoc.value ? "legal.metaUpcoming" : "legal.meta", {
    version: props.doc.version,
    date: formatLegalDate(props.doc.effective_at),
  })
);

const upcoming = computed(() =>
  !props.archived && props.doc.upcoming
    ? {
        version: props.doc.upcoming.version,
        date: formatLegalDate(props.doc.upcoming.effective_at),
        to: path(props.doc.upcoming.version),
      }
    : null
);

const archive = computed(() =>
  props.versions.map((v) => {
    const future = isFutureDate(v.effective_at, today);
    const isCurrent = !props.archived && v.version === props.doc.version;
    const isShown = props.archived && v.version === props.doc.version;
    return {
      ...v,
      future,
      isCurrent,
      isShown,
      date: formatLegalDate(v.effective_at),
      to: isCurrent ? currentPath.value : path(v.version),
    };
  })
);

const otherDocs = computed(() =>
  LEGAL_DOC_SLUGS.filter((s) => s !== props.slug).map((s) => ({
    slug: s,
    to: legalDocPath(locale.value, s),
    label: t(`legal.docs.${s.replaceAll("-", "_")}`),
  }))
);
</script>

<template>
  <main class="legal page--dark">
    <UiPageHeader :eyebrow="$t('legal.eyebrow')" :title="doc.title" />

    <div class="legal__inner">
      <p class="legal__meta">{{ metaLine }}</p>

      <p v-if="archived && !isUpcomingDoc" class="legal__notice legal__notice--archived" role="note">
        {{ $t("legal.archivedNotice") }}
        <NuxtLink :to="currentPath">{{ $t("legal.currentLink") }}</NuxtLink>
      </p>

      <p v-if="upcoming" class="legal__notice" role="note">
        {{ $t("legal.upcomingNotice", { version: upcoming.version, date: upcoming.date }) }}
        <NuxtLink :to="upcoming.to">{{ $t("legal.upcomingLink") }}</NuxtLink>
      </p>

      <div class="legal__text" v-cms-html="doc.html" />

      <section v-if="doc.change_summary" class="legal__block">
        <h2 class="legal__h">{{ $t("legal.changes") }}</h2>
        <p class="legal__summary">{{ doc.change_summary }}</p>
      </section>

      <section v-if="archive.length" class="legal__block">
        <h2 class="legal__h">{{ $t("legal.archiveTitle") }}</h2>
        <ul class="legal__archive">
          <li v-for="v in archive" :key="v.version" class="legal__row">
            <NuxtLink
              :to="v.to"
              class="legal__row-link"
              :aria-current="v.isCurrent || v.isShown ? 'page' : undefined"
            >
              {{ $t("legal.versionLabel") }} {{ v.version }}
            </NuxtLink>
            <span class="legal__row-date">
              <template v-if="v.future">{{ $t("legal.willBeInForce", { date: v.date }) }}</template>
              <template v-else>{{ $t("legal.inForceFrom") }} {{ v.date }}</template>
            </span>
            <span v-if="v.isCurrent" class="legal__badge">{{ $t("legal.inForce") }}</span>
            <span v-if="v.change_summary" class="legal__row-note">{{ v.change_summary }}</span>
          </li>
        </ul>
      </section>

      <nav class="legal__block" :aria-label="$t('legal.otherDocs')">
        <h2 class="legal__h">{{ $t("legal.otherDocs") }}</h2>
        <ul class="legal__others">
          <li v-for="o in otherDocs" :key="o.slug">
            <NuxtLink :to="o.to">{{ o.label }}</NuxtLink>
          </li>
        </ul>
      </nav>
    </div>
  </main>
</template>

<style scoped>
.page--dark {
  background: var(--c-ground-paint);
  color: var(--c-ink);
  min-height: 100vh;
}

.legal__inner {
  max-width: 780px;
  margin: 0 auto;
  padding: 0 1.5rem 6rem;
}

.legal__meta {
  margin: 0 0 1.5rem;
  color: var(--lt-ink-muted, var(--c-ink-2));
  font-size: 0.95rem;
}

.legal__notice {
  margin: 0 0 2rem;
  padding: 1rem 1.25rem;
  border-left: 3px solid var(--c-accent);
  border-radius: 0 0.75rem 0.75rem 0;
  background: rgba(var(--c-accent-rgb), 0.07);
  color: var(--c-ink);
  line-height: 1.6;
}

.legal__notice--archived {
  border-left-color: var(--c-warn, #f5c26b);
  background: rgba(var(--c-fg-rgb), 0.05);
}

.legal__notice a,
.legal__others a,
.legal__row-link {
  color: var(--lt-link-teal, var(--c-accent));
  text-decoration: underline;
  text-underline-offset: 3px;
}

.legal__notice a:hover,
.legal__others a:hover,
.legal__row-link:hover {
  color: var(--lt-link-hover-teal, var(--c-teal-soft));
}

.legal__text {
  max-width: 72ch;
  min-width: 0;
  line-height: 1.7;
  color: var(--c-ink-1);
  overflow-wrap: break-word;
}

.legal__text :deep(h2),
.legal__text :deep(h3),
.legal__text :deep(h4) {
  color: var(--c-ink);
  font-weight: 700;
  line-height: 1.3;
  scroll-margin-top: 92px;
  text-wrap: balance;
}

.legal__text :deep(h2) {
  margin: 2.5rem 0 0.875rem;
  font-size: clamp(1.3rem, 2.4vw, 1.6rem);
}

.legal__text :deep(h3) {
  margin: 1.75rem 0 0.625rem;
  font-size: 1.15rem;
}

.legal__text :deep(h4) {
  margin: 1.5rem 0 0.5rem;
  font-size: 1rem;
}

.legal__text :deep(p) {
  margin: 0 0 1rem;
}

.legal__text :deep(ul),
.legal__text :deep(ol) {
  margin: 0 0 1rem;
  padding-left: 1.5rem;
}

.legal__text :deep(li) {
  margin: 0.4rem 0;
}

.legal__text :deep(a) {
  color: var(--lt-link-teal, var(--c-accent));
  text-decoration: underline;
  text-underline-offset: 3px;
}

.legal__text :deep(a:hover) {
  color: var(--lt-link-hover-teal, var(--c-teal-soft));
}

.legal__text :deep(table) {
  display: block;
  max-width: 100%;
  margin: 1.5rem 0;
  overflow-x: auto;
  border-collapse: collapse;
  font-size: 0.95rem;
}

.legal__text :deep(th),
.legal__text :deep(td) {
  min-width: 8rem;
  padding: 0.625rem 0.875rem;
  border: 1px solid rgba(var(--c-fg-rgb), calc(0.14 * var(--c-line-k, 1)));
  text-align: left;
  vertical-align: top;
}

.legal__text :deep(th) {
  color: var(--c-ink);
  background: rgba(var(--c-sky-rgb), 0.08);
}

.legal__text :deep(hr) {
  margin: 2.5rem 0;
  border: 0;
  border-top: 1px solid rgba(var(--c-sky-rgb), calc(0.2 * var(--c-line-k, 1)));
}

.legal__block {
  margin-top: 3.5rem;
  max-width: 72ch;
}

.legal__h {
  margin: 0 0 0.875rem;
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--c-strong);
}

.legal__summary {
  margin: 0;
  color: var(--c-ink-2);
  line-height: 1.6;
}

.legal__archive,
.legal__others {
  margin: 0;
  padding: 0;
  list-style: none;
}

.legal__row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 1rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid rgba(var(--c-fg-rgb), calc(0.1 * var(--c-line-k, 1)));
}

.legal__row-date {
  color: var(--c-ink-2);
  font-size: 0.9rem;
}

.legal__badge {
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: rgba(var(--c-accent-rgb), 0.14);
  color: var(--lt-link-teal, var(--c-accent));
  font-size: 0.75rem;
  font-weight: 600;
}

.legal__row-note {
  flex-basis: 100%;
  color: var(--c-ink-2);
  font-size: 0.9rem;
}

.legal__others li {
  margin: 0.5rem 0;
}
</style>
