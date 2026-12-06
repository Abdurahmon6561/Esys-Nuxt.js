// Express-audit scoring. Pure functions shared by the report UI and tests.
//
// Total = 35% Lighthouse performance + 25% Lighthouse SEO + 40% our checks.
// Missing PageSpeed parts are dropped and the rest re-weighted, so a site
// that blocks Lighthouse still gets a score from the checks alone.

export type CheckStatus = "good" | "warn" | "fail" | "info" | "skipped";
export type CheckGroup =
  | "availability"
  | "indexing"
  | "content"
  | "social"
  | "mobile"
  | "speed"
  | "analytics";

export interface AuditCheck {
  id: string;
  group: CheckGroup;
  status: CheckStatus;
  critical: boolean;
  value: Record<string, unknown>;
  // Speed rows are shown but already counted through the Lighthouse part.
  unscored?: boolean;
}

export interface LabMetric {
  value: number;
  display?: string | null;
}

export interface SpeedLab {
  performance_score: number | null;
  seo_score: number | null;
  lcp?: LabMetric | null;
  cls?: LabMetric | null;
  tbt?: LabMetric | null;
  fcp?: LabMetric | null;
}

export interface SpeedField {
  overall_category?: string | null;
}

export const GROUP_ORDER: CheckGroup[] = [
  "availability",
  "indexing",
  "content",
  "social",
  "mobile",
  "speed",
  "analytics",
];

// Checks per group as the backend (PageChecks) and speedChecks() produce
// them with full PageSpeed data: 39 in total, the number the page promises.
// Update together with the "39" in tools.audit.groupsInfo.title (tested).
export const GROUP_CHECK_COUNTS: Record<CheckGroup, number> = {
  availability: 8,
  indexing: 6,
  content: 9,
  social: 6,
  mobile: 2,
  speed: 5,
  analytics: 3,
};

const STATUS_POINTS: Partial<Record<CheckStatus, number>> = {
  good: 1,
  warn: 0.5,
  fail: 0,
};
const CRITICAL_WEIGHT = 3;
const WEIGHTS = { performance: 0.35, seo: 0.25, checks: 0.4 } as const;

export function checksScore(checks: AuditCheck[]): number | null {
  let earned = 0;
  let possible = 0;
  for (const check of checks) {
    const points = STATUS_POINTS[check.status];
    if (points === undefined || check.unscored) continue;
    const weight = check.critical ? CRITICAL_WEIGHT : 1;
    earned += points * weight;
    possible += weight;
  }
  return possible === 0 ? null : Math.round((earned / possible) * 100);
}

export function totalScore(parts: {
  checks: number | null;
  performance?: number | null;
  seo?: number | null;
}): number | null {
  let sum = 0;
  let weight = 0;
  for (const key of ["performance", "seo", "checks"] as const) {
    const value = parts[key];
    if (typeof value !== "number" || Number.isNaN(value)) continue;
    sum += value * WEIGHTS[key];
    weight += WEIGHTS[key];
  }
  return weight === 0 ? null : Math.round(sum / weight);
}

export type ScoreBand = "good" | "average" | "poor";

export function scoreBand(score: number): ScoreBand {
  if (score >= 85) return "good";
  if (score >= 50) return "average";
  return "poor";
}

const SEVERITY: Partial<Record<CheckStatus, number>> = { fail: 2, warn: 1 };

// What to fix first: failures before warnings, critical before minor.
// Speed metrics (LCP, TBT, ...) are symptoms of one problem, so at most
// one of them takes a slot; the rest go to issues the owner can act on.
export function priorityFixes(checks: AuditCheck[], limit = 5): AuditCheck[] {
  const ranked = checks
    .filter((check) => SEVERITY[check.status] !== undefined)
    .map((check, index) => ({ check, index }))
    .sort((a, b) => {
      const rank = (c: AuditCheck) =>
        (SEVERITY[c.status] ?? 0) * 10 + (c.critical ? 5 : 0) + (c.unscored ? 0 : 1);
      return rank(b.check) - rank(a.check) || a.index - b.index;
    })
    .map(({ check }) => check);

  let speedTaken = false;
  return ranked
    .filter((check) => {
      if (!check.unscored) return true;
      if (speedTaken) return false;
      speedTaken = true;
      return true;
    })
    .slice(0, limit);
}

const band = (value: number, good: number, poor: number): CheckStatus =>
  value <= good ? "good" : value <= poor ? "warn" : "fail";

const scoreStatus = (score: number): CheckStatus =>
  score >= 90 ? "good" : score >= 50 ? "warn" : "fail";

// Core Web Vitals thresholds from web.dev (lab values, mobile).
export function speedChecks(lab: SpeedLab | null, field: SpeedField | null): AuditCheck[] {
  const rows: AuditCheck[] = [];
  const add = (
    id: string,
    group: CheckGroup,
    status: CheckStatus,
    value: Record<string, unknown> = {},
  ) => rows.push({ id, group, status, critical: false, value, unscored: true });

  if (!lab) {
    add("mobile_speed", "mobile", "skipped");
    for (const id of ["lcp", "cls", "tbt", "fcp", "field_data"]) add(id, "speed", "skipped");
    return rows;
  }

  const perf = lab.performance_score;
  add("mobile_speed", "mobile", perf == null ? "skipped" : scoreStatus(perf), { score: perf });

  const metric = (id: "lcp" | "cls" | "tbt" | "fcp", good: number, poor: number) => {
    const item = lab[id];
    if (!item) return add(id, "speed", "skipped");
    add(id, "speed", band(item.value, good, poor), {
      value: item.value,
      display: item.display ?? null,
    });
  };
  metric("lcp", 2500, 4000);
  metric("cls", 0.1, 0.25);
  metric("tbt", 200, 600);
  metric("fcp", 1800, 3000);

  const category = field?.overall_category ?? null;
  add(
    "field_data",
    "speed",
    category === "FAST" ? "good" : category === "AVERAGE" ? "warn" : category === "SLOW" ? "fail" : "info",
    { category },
  );
  return rows;
}

// Loose client-side check before calling the backend (which normalizes).
export function looksLikeSite(input: string): boolean {
  const value = input.trim();
  if (!value || value.length > 2048 || /\s/.test(value)) return false;
  const host = value.replace(/^https?:\/\//i, "").split(/[/?#]/)[0] ?? "";
  return /^[^.\s]+(\.[^.\s]+)+$/.test(host) && !/^\d+(\.\d+){3}$/.test(host);
}

export function displayHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
