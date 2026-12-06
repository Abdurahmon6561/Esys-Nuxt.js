// Body checks for the express-audit POST routes proxied to the backend.
// The backend validates again; this only keeps junk off the BasicAuth hop.
export const AUDIT_RUN_PATHS = new Set(["audit/page", "audit/speed", "audit/shot"]);
export const AUDIT_LEAD_PATH = "audit/lead";
const LOCALES = new Set(["ru", "uz", "en"]);
const CHECK_ID_RE = /^[a-z_]{1,40}$/;

const isText = (value: unknown, max: number, min = 1): value is string =>
  typeof value === "string" && value.trim().length >= min && value.length <= max;

export function isValidAuditBody(path: string, body: unknown): boolean {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  const data = body as Record<string, unknown>;
  if (!isText(data.url, 2048)) return false;
  if (data.locale != null && !LOCALES.has(String(data.locale))) return false;
  if (AUDIT_RUN_PATHS.has(path)) return true;
  if (path !== AUDIT_LEAD_PATH) return false;

  if (!isText(data.name, 100) || !isText(data.contact, 200, 5)) return false;
  if (!LOCALES.has(String(data.locale))) return false;
  if (data.score != null && (!Number.isInteger(data.score) || (data.score as number) < 0 || (data.score as number) > 100)) return false;
  if (data.problems != null) {
    if (!Array.isArray(data.problems) || data.problems.length > 60) return false;
    if (!data.problems.every((id) => typeof id === "string" && CHECK_ID_RE.test(id))) return false;
  }
  return true;
}

// Sliding-window limiter per IP; per pm2 worker, the backend limits globally.
export function createRateLimiter(windowMs: number, max: number) {
  const hits = new Map<string, number[]>();
  return (key: string, now = Date.now()): boolean => {
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) {
      for (const [k, times] of hits) {
        if (!times.some((t) => now - t < windowMs)) hits.delete(k);
      }
    }
    return recent.length > max;
  };
}

const IP_RE = /^[0-9a-f.:]{3,45}$/i;

// Client address for rate limits. The first X-Forwarded-For entry is set by
// the client and can be rotated at will, so prefer what our own edge wrote:
// Cloudflare's CF-Connecting-IP, then nginx's X-Real-IP, then the LAST
// X-Forwarded-For hop (appended by the proxy in front of Node).
export function resolveClientIp(
  headers: Record<string, string | string[] | undefined>,
  socketIp?: string,
): string {
  const pick = (name: string) => {
    const value = headers[name];
    return (Array.isArray(value) ? value[value.length - 1] : value)?.trim();
  };
  const forwarded = pick("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean);
  for (const candidate of [pick("cf-connecting-ip"), pick("x-real-ip"), forwarded?.at(-1), socketIp]) {
    if (candidate && IP_RE.test(candidate)) return candidate;
  }
  return "unknown";
}
