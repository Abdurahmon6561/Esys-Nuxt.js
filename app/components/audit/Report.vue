<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  GROUP_ORDER,
  displayHost,
  priorityFixes,
  scoreBand,
  type AuditCheck,
} from "../../utils/audit/score.ts";
import type { PageResult, SpeedResult } from "../../composables/useExpressAudit.ts";

const props = defineProps<{
  page: PageResult;
  speed: SpeedResult | null;
  desktopShot?: string | null;
  shotPending?: boolean;
  speedPhase: "idle" | "pending" | "done" | "error";
  speedError: "quota" | "unavailable" | "blocked" | null;
  checks: AuditCheck[];
  parts: { performance: number | null; seo: number | null; checks: number | null };
  score: number | null;
  counts: { good: number; warn: number; fail: number };
}>();
const emit = defineEmits<{ again: [] }>();

const { t, te, locale } = useI18n();
const track = useTrackEvent();

// Problems first: passing checks stay one click away but do not bury the
// issues and the lead form under a wall of green rows.
const onlyProblems = ref(props.counts.fail + props.counts.warn > 0);
const copied = ref(false);
const root = ref<HTMLElement | null>(null);
let copyTimer: ReturnType<typeof setTimeout> | undefined;

const host = computed(() => displayHost(props.page.final_url));
const shot = computed(() => {
  const src = props.speed?.screenshot;
  return typeof src === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(src) ? src : null;
});
const band = computed(() => (props.score === null ? null : scoreBand(props.score)));
const fixes = computed(() => priorityFixes(props.checks, 5));
const problems = computed(() =>
  props.checks.filter((c) => c.status === "fail" || c.status === "warn").map((c) => c.id),
);
const checkedAt = computed(() =>
  new Intl.DateTimeFormat(locale.value === "uz" ? "uz-Latn" : locale.value, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(props.page.checked_at)),
);

const groups = computed(() =>
  GROUP_ORDER.map((group) => {
    const all = props.checks.filter((c) => c.group === group);
    const rows = onlyProblems.value
      ? all.filter((c) => c.status === "fail" || c.status === "warn")
      : all;
    return {
      group,
      rows,
      good: all.filter((c) => c.status === "good").length,
      total: all.length,
      issues: all.filter((c) => c.status === "fail" || c.status === "warn").length,
      pending: group === "speed" && props.speedPhase === "pending",
    };
  }).filter((g) => g.total > 0 || g.pending),
);

const partRows = computed(() =>
  (["performance", "seo", "checks"] as const).map((key) => ({
    key,
    value: props.parts[key],
    pending: key !== "checks" && props.speedPhase === "pending",
  })),
);

const opportunities = computed(() =>
  // Only audits we have written copy for: raw Lighthouse titles are in
  // whatever language PageSpeed chose and read like developer notes.
  (props.speed?.opportunities ?? []).filter((item) => te(`tools.audit.opportunities.${item.id}`)).map((item) => ({
    ...item,
    label: t(`tools.audit.opportunities.${item.id}`),
    seconds: item.savings_ms >= 100 ? (item.savings_ms / 1000).toLocaleString(locale.value, { maximumFractionDigits: 1 }) : null,
  })),
);

async function copyLink() {
  const url = new URL(window.location.href);
  url.searchParams.set("url", props.page.url);
  try {
    await navigator.clipboard.writeText(url.toString());
    copied.value = true;
    track("audit_copy_link");
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copied.value = false), 2500);
  } catch {
    // Older browsers / insecure context: copy through a hidden textarea.
    const area = document.createElement("textarea");
    area.value = url.toString();
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    copied.value = document.execCommand("copy");
    area.remove();
  }
}

function goToLead() {
  track("audit_nudge_click");
  document.getElementById("audit-lead-title")?.scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(() => (document.querySelector(".lead input") as HTMLInputElement | null)?.focus({ preventScroll: true }), 400);
}

function print() {
  track("audit_print");
  window.print();
}

// Print shows every "how to fix" block, so the PDF is a complete report.
function openAll() {
  root.value?.querySelectorAll("details").forEach((el) => (el.open = true));
}

onMounted(() => window.addEventListener("beforeprint", openAll));
onBeforeUnmount(() => {
  window.removeEventListener("beforeprint", openAll);
  clearTimeout(copyTimer);
});
</script>

<template>
  <section ref="root" class="report" aria-labelledby="audit-report-title">
    <header class="report__head">
      <AuditScoreRing :score="score" :label="$t('tools.audit.report.score')" :out-of="$t('tools.audit.report.outOf')" />
      <div class="report__verdict">
        <p class="report__kicker">{{ $t("tools.audit.report.title") }}</p>
        <h2 id="audit-report-title" class="report__host">
          <a :href="page.final_url" target="_blank" rel="noopener nofollow">{{ host }}</a>
        </h2>
        <p v-if="band" class="report__band" :class="`report__band--${band}`">
          {{ $t(`tools.audit.report.bands.${band}`) }}
        </p>
        <p v-if="band" class="report__band-text">{{ $t(`tools.audit.report.bandText.${band}`) }}</p>
        <p class="report__meta">
          {{ $t("tools.audit.report.summary", counts) }} ·
          <time :datetime="page.checked_at">{{ $t("tools.audit.report.checkedAt", { date: checkedAt }) }}</time>
        </p>
      </div>
      <dl class="report__parts">
        <div v-for="part in partRows" :key="part.key" class="part">
          <dt>{{ $t(`tools.audit.report.parts.${part.key}`) }}</dt>
          <dd>
            <span class="part__value">
              {{ part.pending ? $t("tools.audit.report.partPending") : part.value ?? $t("tools.audit.report.partMissing") }}
            </span>
            <span class="part__bar" :class="{ 'part__bar--pending': part.pending }" aria-hidden="true">
              <span
                v-if="part.value !== null"
                class="part__fill"
                :class="`part__fill--${scoreBand(part.value)}`"
                :style="{ transform: `scaleX(${part.value / 100})` }"
              />
            </span>
          </dd>
        </div>
      </dl>
      <AuditDevices
        v-if="shot || desktopShot || speedPhase === 'pending' || shotPending"
        class="report__devices"
        :desktop="desktopShot ?? null"
        :mobile="shot"
        :host="host"
        :desktop-pending="!!shotPending"
        :mobile-pending="speedPhase === 'pending'"
      />
      <p class="report__weights">{{ $t("tools.audit.report.weights") }}</p>
    </header>

    <p v-if="speedPhase === 'pending'" class="report__note" role="status">
      <span class="report__note-dot" aria-hidden="true" />
      {{ $t("tools.audit.report.speedPending") }}
    </p>
    <p v-else-if="speedPhase === 'error' && speedError" class="report__note report__note--muted" role="status">
      {{ $t(`tools.audit.report.speedFailed.${speedError}`) }}
    </p>

    <section class="report__block" aria-labelledby="audit-priority">
      <h3 id="audit-priority" class="report__block-title">{{ $t("tools.audit.report.priority") }}</h3>
      <ol v-if="fixes.length" class="report__rows">
        <AuditCheckRow v-for="check in fixes" :key="`p-${check.id}`" :check="check" show-group />
      </ol>
      <p v-else class="report__empty">{{ $t("tools.audit.report.priorityEmpty") }}</p>
      <div v-if="problems.length" class="nudge">
        <p class="nudge__text">{{ $t("tools.audit.report.nudge.text", { host, n: problems.length }) }}</p>
        <button type="button" class="nudge__cta" @click="goToLead">{{ $t("tools.audit.report.nudge.cta") }}</button>
      </div>
    </section>

    <div class="report__toolbar">
      <div class="toggle" role="group" :aria-label="$t('tools.audit.report.all')">
        <button type="button" :aria-pressed="!onlyProblems" @click="onlyProblems = false">
          {{ $t("tools.audit.report.all") }}
        </button>
        <button type="button" :aria-pressed="onlyProblems" @click="onlyProblems = true">
          {{ $t("tools.audit.report.problems") }}
          <span class="toggle__count">{{ counts.fail + counts.warn }}</span>
        </button>
      </div>
    </div>

    <section
      v-for="item in groups"
      :key="item.group"
      class="report__block"
      :aria-labelledby="`audit-group-${item.group}`"
    >
      <h3 :id="`audit-group-${item.group}`" class="report__block-title">
        {{ $t(`tools.audit.groups.${item.group}`) }}
        <span v-if="item.issues" class="report__issues">
          <span aria-hidden="true">{{ item.issues }}</span>
          <span class="sr-only">{{ $t("tools.audit.report.issuesLabel", { n: item.issues }) }}</span>
        </span>
      </h3>
      <p v-if="item.pending" class="report__empty">{{ $t("tools.audit.progress.speed") }}…</p>
      <ul v-else-if="item.rows.length" class="report__rows">
        <AuditCheckRow v-for="check in item.rows" :key="check.id" :check="check" />
      </ul>
      <p v-if="onlyProblems && !item.pending && item.good" class="report__passed" :class="{ 'report__passed--alone': !item.rows.length }">
        {{ $t("tools.audit.report.groupPassed", { good: item.good, total: item.total }) }}
      </p>

      <template v-if="item.group === 'speed' && speed">
        <div v-if="opportunities.length" class="opps">
          <h4 class="opps__title">{{ $t("tools.audit.report.opportunities") }}</h4>
          <ul class="opps__list">
            <li v-for="opp in opportunities" :key="opp.id">
              <span>{{ opp.label }}</span>
              <span v-if="opp.seconds" class="opps__saving">{{ $t("tools.audit.report.saving", { value: opp.seconds }) }}</span>
            </li>
          </ul>
        </div>
        <p v-if="speed.field_scope" class="report__footnote">
          {{ $t(`tools.audit.report.fieldScope.${speed.field_scope}`) }}
        </p>
      </template>
    </section>

    <AuditLeadForm
      :url="page.url"
      :score="score"
      :problems="problems"
      :host="host"
      :focus="fixes.map((check) => ({ id: check.id, status: check.status }))"
    />

    <div class="report__actions">
      <button type="button" class="action" @click="copyLink">
        {{ copied ? $t("tools.audit.report.actions.copied") : $t("tools.audit.report.actions.copy") }}
      </button>
      <button type="button" class="action" @click="print">{{ $t("tools.audit.report.actions.print") }}</button>
      <button type="button" class="action action--ghost" @click="emit('again')">
        {{ $t("tools.audit.report.actions.again") }}
      </button>
    </div>
  </section>
</template>

<style scoped src="./report.css"></style>
