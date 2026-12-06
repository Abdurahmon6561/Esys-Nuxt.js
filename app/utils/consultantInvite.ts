// When the consultant's "let's talk" bubble may pop up. Not over a tool
// that has its own call to action (on mobile it covered the form hint),
// and never while the visitor is typing somewhere.
const QUIET_PATH_RE = /^(?:\/(?:en|uz))?\/tools\/website-seo-checker\/?$/;
const TYPING_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

export function shouldShowConsultantInvite(context: {
  path: string;
  focusedTag?: string | null;
  focusedEditable?: boolean;
}): boolean {
  if (QUIET_PATH_RE.test(context.path)) return false;
  if (context.focusedEditable || TYPING_TAGS.has((context.focusedTag ?? "").toUpperCase())) return false;
  return true;
}
