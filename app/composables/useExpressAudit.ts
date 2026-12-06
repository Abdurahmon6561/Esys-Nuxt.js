// Express-audit state: runs the fast page checks and the slow PageSpeed
// measurement in parallel and exposes one merged, scored report.
import { computed, ref, shallowRef } from "vue";
import {
  checksScore,
  looksLikeSite,
  scoreBand,
  speedChecks,
  totalScore,
  type AuditCheck,
  type SpeedField,
  type SpeedLab,
} from "../utils/audit/score.ts";

export interface PageResult {
  url: string;
  final_url: string;
  checks: AuditCheck[];
  checked_at: string;
}

export interface Opportunity {
  id: string;
  title: string;
  savings_ms: number;
  savings_bytes: number;
}

export interface SpeedResult {
  url: string;
  lab: SpeedLab;
  field: SpeedField | null;
  field_scope: "url" | "origin" | null;
  opportunities: Opportunity[];
  /** Lighthouse mobile viewport screenshot (data URI), null when absent. */
  screenshot?: string | null;
  checked_at: string;
}

type Phase = "idle" | "running" | "done" | "error";
type SpeedPhase = "idle" | "pending" | "done" | "error";
export type AuditError = "invalid" | "blocked" | "unreachable" | "rate" | "server";

const errorFromStatus = (error: unknown): AuditError => {
  const status = (error as { statusCode?: number; status?: number })?.statusCode
    ?? (error as { status?: number })?.status;
  if (status === 422) return "invalid";
  if (status === 429) return "rate";
  return "server";
};

export function useExpressAudit() {
  const { locale } = useI18n();
  const track = useTrackEvent();

  const phase = ref<Phase>("idle");
  const error = ref<AuditError | null>(null);
  const target = ref("");
  const page = shallowRef<PageResult | null>(null);
  const speed = shallowRef<SpeedResult | null>(null);
  const speedPhase = ref<SpeedPhase>("idle");
  const speedError = ref<"quota" | "unavailable" | "blocked" | null>(null);
  /** Desktop screenshot of the checked site (laptop mockup); null until/unless it arrives. */
  const desktopShot = ref<string | null>(null);
  const shotPending = ref(false);
  let runId = 0;

  const post = <T>(path: string, body: Record<string, unknown>) =>
    $fetch<T>(`/api/backend/${path}`, {
      method: "POST",
      body,
      headers: { "Content-Language": locale.value },
    });

  const checks = computed<AuditCheck[]>(() => {
    if (!page.value) return [];
    const base = page.value.checks;
    if (speedPhase.value === "pending") return base;
    return [...base, ...speedChecks(speed.value?.lab ?? null, speed.value?.field ?? null)];
  });

  const parts = computed(() => ({
    performance: speed.value?.lab.performance_score ?? null,
    seo: speed.value?.lab.seo_score ?? null,
    checks: checksScore(page.value?.checks ?? []),
  }));

  const score = computed(() => (page.value ? totalScore(parts.value) : null));

  const counts = computed(() => {
    const result = { good: 0, warn: 0, fail: 0 };
    for (const check of checks.value) {
      if (check.status in result) result[check.status as keyof typeof result]++;
    }
    return result;
  });

  async function runSpeed(url: string, id: number) {
    speedPhase.value = "pending";
    try {
      const result = await post<SpeedResult & { error?: string }>("audit/speed", {
        url,
        locale: locale.value,
      });
      if (id !== runId) return;
      if (result.error) {
        speedError.value = (["quota", "blocked"].includes(result.error)
          ? result.error
          : "unavailable") as typeof speedError.value;
        speedPhase.value = "error";
        return;
      }
      speed.value = result;
      speedPhase.value = "done";
    } catch {
      if (id !== runId) return;
      speedError.value = "unavailable";
      speedPhase.value = "error";
    }
  }

  // Best effort: the report works without it, so failures stay silent.
  async function runShot(url: string, id: number) {
    shotPending.value = true;
    try {
      const result = await post<{ screenshot?: string | null; error?: string }>("audit/shot", { url });
      if (id !== runId || result.error) return;
      const src = result.screenshot;
      if (typeof src === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(src)) desktopShot.value = src;
    } catch {
      /* no laptop screenshot this time */
    } finally {
      if (id === runId) shotPending.value = false;
    }
  }

  async function run(input: string) {
    const url = input.trim();
    if (!looksLikeSite(url)) {
      error.value = "invalid";
      phase.value = "error";
      return false;
    }

    const id = ++runId;
    target.value = url;
    phase.value = "running";
    error.value = null;
    page.value = null;
    speed.value = null;
    speedError.value = null;
    desktopShot.value = null;
    track("audit_start");

    const speedTask = runSpeed(url, id);
    void runShot(url, id);
    try {
      const result = await post<PageResult & { error?: string }>("audit/page", { url });
      if (id !== runId) return false;
      if (result.error) {
        error.value = result.error === "blocked" ? "blocked" : "unreachable";
        phase.value = "error";
        speedPhase.value = "idle";
        runId++;
        return false;
      }
      page.value = result;
      phase.value = "done";
    } catch (failure) {
      if (id !== runId) return false;
      error.value = errorFromStatus(failure);
      phase.value = "error";
      speedPhase.value = "idle";
      runId++;
      return false;
    }

    await speedTask;
    if (id === runId && score.value !== null) {
      track("audit_complete", { band: scoreBand(score.value), score: score.value });
    }
    return true;
  }

  function reset() {
    runId++;
    phase.value = "idle";
    error.value = null;
    page.value = null;
    speed.value = null;
    speedPhase.value = "idle";
    speedError.value = null;
    desktopShot.value = null;
    shotPending.value = false;
  }

  return {
    desktopShot,
    shotPending,
    phase,
    error,
    target,
    page,
    speed,
    speedPhase,
    speedError,
    checks,
    parts,
    score,
    counts,
    run,
    reset,
    post,
  };
}
