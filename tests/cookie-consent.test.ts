import { test, mock } from "node:test";
import assert from "node:assert/strict";
import {
  KEY,
  LEGACY_KEY,
  CONSENT_EVENT,
  readConsent,
  writeConsent,
  allows,
  gtagConsentState,
  isTrackerCookie,
  downgradedCategories,
  cookieDomains,
  clearTrackerCookies,
} from "../app/utils/cookieConsent.js";

const memoryStorage = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => void data.set(k, String(v)),
    removeItem: (k: string) => void data.delete(k),
  };
};

test("readConsent returns null for empty, garbage and wrong version", () => {
  assert.equal(readConsent(memoryStorage()), null);
  assert.equal(readConsent(memoryStorage({ [KEY]: "not json" })), null);
  assert.equal(readConsent(memoryStorage({ [KEY]: "null" })), null);
  assert.equal(readConsent(memoryStorage({ [KEY]: JSON.stringify({ v: 1, analytics: true }) })), null);
  assert.equal(readConsent(memoryStorage({ [LEGACY_KEY]: "declined" })), null);
});

test("readConsent migrates the legacy accepted flag once", () => {
  const storage = memoryStorage({ [LEGACY_KEY]: "accepted" });
  const consent = readConsent(storage, new Date("2026-12-15T10:00:00Z"));
  assert.deepEqual(consent, { v: 2, analytics: true, marketing: true, ts: "2026-12-15T10:00:00.000Z" });
  assert.ok(storage.getItem(KEY), "v2 record is stored");
});

test("flags are strict booleans", () => {
  const storage = memoryStorage({ [KEY]: JSON.stringify({ v: 2, analytics: "yes", marketing: 1, ts: 5 }) });
  assert.deepEqual(readConsent(storage), { v: 2, analytics: false, marketing: false, ts: "" });
});

test("writeConsent round-trips with a timestamp", () => {
  const storage = memoryStorage();
  const written = writeConsent(storage, { analytics: true, marketing: false }, new Date("2026-12-15T10:00:00Z"));
  assert.deepEqual(written, { v: 2, analytics: true, marketing: false, ts: "2026-12-15T10:00:00.000Z" });
  assert.deepEqual(readConsent(storage), written);
  assert.deepEqual(JSON.parse(storage.getItem(KEY)!), written);
});

test("allows matrix", () => {
  const all = { v: 2, analytics: true, marketing: true, ts: "" };
  const analyticsOnly = { v: 2, analytics: true, marketing: false, ts: "" };
  assert.equal(allows(null, "necessary"), true);
  assert.equal(allows(null, "analytics"), false);
  assert.equal(allows(null, "marketing"), false);
  assert.equal(allows(all, "analytics"), true);
  assert.equal(allows(all, "marketing"), true);
  assert.equal(allows(analyticsOnly, "analytics"), true);
  assert.equal(allows(analyticsOnly, "marketing"), false);
  assert.equal(allows(all, "unknown"), false);
});

test("gtagConsentState maps analytics and marketing", () => {
  assert.deepEqual(gtagConsentState(null), {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  assert.deepEqual(gtagConsentState({ v: 2, analytics: true, marketing: false, ts: "" }), {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
});

// ---- plugin gating ----

const setup = (stored: Record<string, string>) => {
  const target = new EventTarget();
  const storage = memoryStorage(stored);
  const appended: any[] = [];
  const g = globalThis as any;
  const saved: Record<string, any> = {};
  const set = (key: string, value: any) => {
    saved[key] = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  };
  set("window", target);
  set("localStorage", storage);
  set("document", {
    head: { appendChild: (el: any) => appended.push(el) },
    createElement: () => ({}),
  });
  set("defineNuxtPlugin", (fn: any) => fn);
  set("useRuntimeConfig", () => ({ public: { metrikaId: "123", gtagId: "G-TEST" } }));
  set("useRouter", () => ({ afterEach: () => {} }));
  set("onInteractionOrAfterLoad", (cb: () => void) => { cb(); return () => {}; });
  const restore = () => {
    for (const key of Object.keys(saved)) {
      if (saved[key]) Object.defineProperty(globalThis, key, saved[key]);
      else delete g[key];
    }
  };
  return { target, storage, appended, restore };
};

const grant = (target: EventTarget, consent: object) =>
  target.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: consent }));

test("metrika does not load tag.js without consent, loads after the event", async () => {
  const env = setup({});
  try {
    const plugin = (await import("../app/plugins/metrika.client.js?a")).default as any;
    plugin({});
    assert.equal(env.appended.length, 0);
    grant(env.target, { v: 2, analytics: false, marketing: true, ts: "" });
    assert.equal(env.appended.length, 0, "marketing alone does not enable Metrika");
    grant(env.target, { v: 2, analytics: true, marketing: false, ts: "" });
    assert.equal(env.appended.length, 1);
    assert.match(env.appended[0].src, /mc\.yandex\.ru\/metrika\/tag\.js/);
    grant(env.target, { v: 2, analytics: true, marketing: true, ts: "" });
    assert.equal(env.appended.length, 1, "loads once");
  } finally {
    env.restore();
  }
});

test("metrika loads immediately when analytics consent is stored", async () => {
  const env = setup({ [KEY]: JSON.stringify({ v: 2, analytics: true, marketing: false, ts: "x" }) });
  try {
    const plugin = (await import("../app/plugins/metrika.client.js?b")).default as any;
    plugin({});
    assert.equal(env.appended.length, 1);
  } finally {
    env.restore();
  }
});

test("gtag requests no gtag.js without consent, loads on marketing or analytics", async () => {
  const env = setup({});
  try {
    const plugin = (await import("../app/plugins/gtag.client.js?a")).default as any;
    plugin({});
    assert.equal(env.appended.length, 0);
    const dl = (globalThis as any).window.dataLayer;
    assert.equal(Array.from(dl[0])[1], "default");
    assert.equal((Array.from(dl[0])[2] as any).analytics_storage, "denied");
    grant(env.target, { v: 2, analytics: false, marketing: true, ts: "" });
    assert.equal(env.appended.length, 1);
    assert.match(env.appended[0].src, /googletagmanager\.com\/gtag\/js\?id=G-TEST/);
    const update = Array.from(dl).map((a: any) => Array.from(a)).find((a: any) => a[1] === "update") as any;
    assert.equal(update[2].ad_storage, "granted");
    assert.equal(update[2].analytics_storage, "denied");
  } finally {
    env.restore();
  }
});

test("useTrackEvent skips ym without analytics consent", async () => {
  const env = setup({});
  try {
    const calls: any[] = [];
    (globalThis as any).window.ym = (...a: any[]) => calls.push(a);
    const { useTrackEvent } = await import("../app/composables/useTrackEvent.js");
    const track = useTrackEvent();
    track("form_submit");
    assert.equal(calls.length, 0);
    env.storage.setItem(KEY, JSON.stringify({ v: 2, analytics: true, marketing: false, ts: "" }));
    track("form_submit");
    assert.equal(calls.length, 1);
  } finally {
    env.restore();
  }
});

test("cookieDomains covers host and parents, never the bare TLD", () => {
  assert.deepEqual(cookieDomains("esys.pro"), ["", "esys.pro", ".esys.pro"]);
  assert.deepEqual(cookieDomains("www.esys.pro"), ["", "www.esys.pro", ".www.esys.pro", "esys.pro", ".esys.pro"]);
  assert.deepEqual(cookieDomains("localhost"), [""]);
  assert.deepEqual(cookieDomains("127.0.0.1"), [""]);
  for (const host of ["esys.pro", "www.esys.pro"]) {
    assert.ok(!cookieDomains(host).some((d) => d === "pro" || d === ".pro"));
  }
});

test("tracker cookie names per category", () => {
  for (const n of ["_ga", "_ga_ABC123", "_gid", "_gat_gtag_X", "_ym_uid", "_ym_d", "yandexuid", "yuidss", "ymex", "yabs-sid"]) {
    assert.equal(isTrackerCookie(n, ["analytics"]), true, n);
    assert.equal(isTrackerCookie(n, ["marketing"]), false, n);
  }
  assert.equal(isTrackerCookie("_gcl_au", ["marketing"]), true);
  assert.equal(isTrackerCookie("_gcl_au", ["analytics"]), false);
  assert.equal(isTrackerCookie("cookie_consent_v2", ["analytics", "marketing"]), false);
  assert.equal(isTrackerCookie("locale", ["analytics", "marketing"]), false);
});

test("downgradedCategories lists only withdrawn categories", () => {
  const all = { v: 2, analytics: true, marketing: true, ts: "" };
  const none = { v: 2, analytics: false, marketing: false, ts: "" };
  assert.deepEqual(downgradedCategories(all, none), ["analytics", "marketing"]);
  assert.deepEqual(downgradedCategories(all, { ...all, marketing: false }), ["marketing"]);
  assert.deepEqual(downgradedCategories(none, all), []);
  assert.deepEqual(downgradedCategories(null, none), []);
});

test("clearTrackerCookies expires matching cookies on every domain variant", () => {
  const writes: string[] = [];
  const doc = { cookie: "_ga=1; _ym_uid=2; _gcl_au=3; keep=4" };
  Object.defineProperty(doc, "cookie", {
    get: () => "_ga=1; _ym_uid=2; _gcl_au=3; keep=4",
    set: (v: string) => void writes.push(v),
  });
  const names = clearTrackerCookies(["analytics"], doc, "www.esys.pro");
  assert.deepEqual(names, ["_ga", "_ym_uid"]);
  assert.equal(writes.length, 2 * 5);
  assert.ok(writes.every((w) => /max-age=0; path=\//.test(w)));
  assert.ok(writes.some((w) => w.startsWith("_ga=;") && w.endsWith("domain=.esys.pro")));
  assert.ok(!writes.some((w) => w.startsWith("keep=") || w.startsWith("_gcl_au=")));
  assert.ok(!writes.some((w) => /domain=\.?pro$/.test(w)));
});
