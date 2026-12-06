// Social preview (og:image) for a shared express-audit report.
// Everything shown comes from the backend's own result for that URL: a score
// taken from the link would let anyone publish "competitor.uz: 12/100" under
// our brand. Text is drawn as glyph paths so the PNG renderer needs no fonts.
import opentype from "opentype.js";
import {
  checksScore,
  displayHost,
  scoreBand,
  speedChecks,
  totalScore,
  type AuditCheck,
  type ScoreBand,
  type SpeedField,
  type SpeedLab,
} from "../../app/utils/audit/score.ts";

export interface OgSummary {
  host: string;
  score: number | null;
  counts: { good: number; warn: number; fail: number };
}

export interface OgLabels {
  tool: string;
  bands: Record<ScoreBand, string>;
  status: { fail: string; warn: string; good: string };
  cta: string;
  path: string;
}

export interface OgFonts {
  bold: opentype.Font;
  semi: opentype.Font;
}

const WIDTH = 1200;
const HEIGHT = 630;
const PAD = 80;
const COLORS = { good: "#5ee0a8", warn: "#f5c26b", fail: "#ff8f8f" } as const;
const BAND_COLOR: Record<ScoreBand, string> = { good: COLORS.good, average: COLORS.warn, poor: COLORS.fail };

const toArrayBuffer = (buf: Uint8Array): ArrayBuffer =>
  buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;

export function loadOgFonts(bold: Uint8Array, semi: Uint8Array): OgFonts {
  return { bold: opentype.parse(toArrayBuffer(bold)), semi: opentype.parse(toArrayBuffer(semi)) };
}

/** Same arithmetic as useExpressAudit, so the preview matches the report. */
export function auditOgSummary(
  page: { final_url: string; checks: AuditCheck[] },
  speed: { lab: SpeedLab; field: SpeedField | null } | null,
): OgSummary {
  const checks = speed ? [...page.checks, ...speedChecks(speed.lab, speed.field)] : page.checks;
  const counts = { good: 0, warn: 0, fail: 0 };
  for (const check of checks) {
    if (check.status in counts) counts[check.status as keyof typeof counts]++;
  }
  const pageScore = checksScore(page.checks);
  const score = speed
    ? totalScore({ checks: pageScore, performance: speed.lab.performance_score, seo: speed.lab.seo_score })
    : null;
  return { host: displayHost(page.final_url), score, counts };
}

function textPath(font: opentype.Font, text: string, x: number, y: number, size: number, fill: string): string {
  const d = font.getPath(text, x, y, size).toPathData(1);
  return d ? `<path d="${d}" fill="${fill}"/>` : "";
}

/** Largest size (down to min) at which text fits maxWidth; truncates beyond that. */
function fit(font: opentype.Font, text: string, maxWidth: number, size: number, min: number): { text: string; size: number } {
  let current = size;
  while (current > min && font.getAdvanceWidth(text, current) > maxWidth) current -= 2;
  let value = text;
  while (value.length > 4 && font.getAdvanceWidth(value, current) > maxWidth) value = `${value.slice(0, -2)}…`;
  return { text: value, size: current };
}

function ring(score: number, band: ScoreBand, fonts: OgFonts, cx: number, cy: number): string {
  const r = 118;
  const length = 2 * Math.PI * r;
  const filled = (Math.max(0, Math.min(100, score)) / 100) * length;
  const number = String(score);
  const size = number.length > 2 ? 82 : 104;
  const width = fonts.bold.getAdvanceWidth(number, size);
  return `<g class="ring">
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(169,214,229,0.14)" stroke-width="22"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${BAND_COLOR[band]}" stroke-width="22" stroke-linecap="round"
    stroke-dasharray="${filled.toFixed(1)} ${length.toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>
  ${textPath(fonts.bold, number, cx - width / 2, cy + size * 0.36, size, "#ffffff")}
</g>`;
}

export function buildAuditOgSvg(summary: OgSummary, labels: OgLabels, fonts: OgFonts): string {
  const hasScore = summary.score !== null;
  const textWidth = hasScore ? 700 : WIDTH - PAD * 2;
  const host = fit(fonts.bold, summary.host, textWidth, 92, 48);
  const parts: string[] = [];

  parts.push(textPath(fonts.bold, "ESYS", PAD, PAD + 30, 40, "#ffffff"));
  const brandWidth = fonts.bold.getAdvanceWidth("ESYS", 40);
  parts.push(textPath(fonts.semi, labels.tool, PAD + brandWidth + 22, PAD + 28, 28, "#9ae2d6"));

  const hostY = 300;
  parts.push(textPath(fonts.bold, host.text, PAD, hostY, host.size, "#ffffff"));

  let y = hostY + 70;
  if (hasScore) {
    const band = scoreBand(summary.score!);
    parts.push(textPath(fonts.semi, labels.bands[band], PAD, y, 40, BAND_COLOR[band]));
    y += 62;
  }

  let x = PAD;
  for (const key of ["fail", "warn", "good"] as const) {
    const label = `${labels.status[key]}: ${summary.counts[key]}`;
    parts.push(`<circle cx="${x + 9}" cy="${y - 10}" r="9" fill="${COLORS[key]}"/>`);
    parts.push(textPath(fonts.semi, label, x + 28, y, 28, "#d5dce8"));
    x += 28 + fonts.semi.getAdvanceWidth(label, 28) + 40;
  }

  parts.push(`<rect x="${PAD}" y="${HEIGHT - 132}" width="${WIDTH - PAD * 2}" height="1" fill="rgba(255,255,255,0.12)"/>`);
  parts.push(textPath(fonts.semi, labels.cta, PAD, HEIGHT - 72, 30, "#ffffff"));
  const pathWidth = fonts.semi.getAdvanceWidth(labels.path, 24);
  parts.push(textPath(fonts.semi, labels.path, WIDTH - PAD - pathWidth, HEIGHT - 74, 24, "#a9d6e5"));

  if (hasScore) parts.push(ring(summary.score!, scoreBand(summary.score!), fonts, WIDTH - PAD - 140, 285));

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
<defs>
  <radialGradient id="glow" cx="85%" cy="10%" r="75%">
    <stop offset="0" stop-color="#2a6f97" stop-opacity="0.55"/>
    <stop offset="1" stop-color="#2a6f97" stop-opacity="0"/>
  </radialGradient>
</defs>
<rect width="${WIDTH}" height="${HEIGHT}" fill="#05051a"/>
<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)"/>
${parts.join("\n")}
</svg>`;
}
