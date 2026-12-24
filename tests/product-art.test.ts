import { after, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "@vue/compiler-sfc";
import { gsap } from "gsap";
import {
  MAIL_ROUTES,
  SITE_BLOCKS,
  alreadyOnShow,
  buildMailTimeline,
  buildSitesTimeline,
  pathOffsets,
  pointerShift,
  typingKeyframes,
} from "../app/utils/productArt.js";

// GSAP registers its attribute plugin only once a window exists.
(globalThis as any).window ??= {};
after(() => gsap.ticker.sleep());

const read = (path: string) => readFileSync(new URL(`../app/components/home/${path}`, import.meta.url), "utf8");

// Classes that the stylesheet hides in the finished picture: motion-only parts.
const hiddenAtRest = () => {
  const hidden = new Set<string>();
  for (const [, selectors, body] of read("product-art.css").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/(^|;)\s*opacity:\s*0\s*;/.test(body)) continue;
    for (const [, name] of selectors.matchAll(/\.(pa-[\w-]+)/g)) hidden.add(name);
  }
  return hidden;
};

// The scene's own markup as stand-in elements. Each one starts in the pose
// the finished picture gives it, with stand-in geometry: a 40x20 box centred
// on (30, 30); as a route, a straight 100-unit line from (0, 0); as text,
// `charWidth` units per character.
const sceneParts = (component: string, { chars = 4, charWidth = 8 } = {}) => {
  const hidden = hiddenAtRest();
  const parts: any[] = [];
  const visit = (node: any, parent: any) => {
    let part = parent;
    if (node.type === 1) {
      const attrs = new Map<string, string>();
      for (const prop of node.props) if (prop.type === 6) attrs.set(prop.name, prop.value?.content ?? "");
      const classes = new Set((attrs.get("class") ?? "").split(/\s+/).filter(Boolean));
      part = {
        classes,
        parent,
        x: 0,
        y: 0,
        scale: 1,
        scaleY: 1,
        rotation: 0,
        strokeDashoffset: 0,
        transformOrigin: "0% 0%",
        opacity: [...classes].some((name) => hidden.has(name)) ? 0 : 1,
        getAttribute: (name: string) => attrs.get(name) ?? null,
        setAttribute: (name: string, value: unknown) => attrs.set(name, String(value)),
        getBBox: () => ({ x: 10, y: 20, width: 40, height: 20 }),
        getTotalLength: () => 100,
        getPointAtLength: (length: number) => ({ x: length, y: 0 }),
        getNumberOfChars: () => chars,
        getSubStringLength: (_start: number, count: number) => count * charWidth,
      };
      parts.push(part);
    }
    (node.children ?? []).forEach((child: any) => visit(child, part));
  };
  visit(parse(read(`${component}.vue`)).descriptor.template!.ast, null);
  return parts;
};

// Class selectors with descendant and list combinators, as the builders use.
const selectIn = (parts: any[]) => (selector: string) =>
  selector.split(",").flatMap((branch) => {
    const [own, ...ancestors] = branch
      .trim()
      .split(/\s+/)
      .map((compound) => compound.split(".").filter(Boolean))
      .reverse();
    return parts.filter((part) => {
      if (!own.every((name) => part.classes.has(name))) return false;
      let node = part.parent;
      for (const compound of ancestors) {
        while (node && !compound.every((name: string) => node.classes.has(name))) node = node.parent;
        if (!node) return false;
        node = node.parent;
      }
      return true;
    });
  });

// Builds a scene's timeline on the real GSAP engine, paused at its start.
const stage = (component: string, build: (api: any) => void, text = {}) => {
  const parts = sceneParts(component, text);
  const q = selectIn(parts);
  const tl = gsap.timeline({ paused: true });
  build({ gsap, tl, q });
  gsap.ticker.tick(); // the opening state is written at the end of the tick
  return { parts, q, tl };
};

const round = (value: number) => Math.round(value * 1000) / 1000;
const shown = (part: any) => part.opacity > 0.001 && Math.abs(part.scale) > 0.001 && Math.abs(part.scaleY) > 0.001;
const poseOf = (part: any) => [part.x, part.y, part.scale, part.scaleY, part.rotation, part.strokeDashoffset].map(round);
const stateOf = (parts: any[]) => parts.map((part) => [...poseOf(part), round(part.opacity), part.getAttribute("width")]);
const label = (part: any) => `.${[...part.classes].join(".")}`;

// Records the tweens a builder schedules, without running them.
const record = (component: string, build: (api: any) => void, text = {}) => {
  const q = selectIn(sceneParts(component, text));
  const tweens: { target: any; vars: any; at: number }[] = [];
  const add = (target: any, vars: any, at: number) => {
    tweens.push({ target: [target].flat()[0], vars, at });
    return tl;
  };
  const tl = {
    to: add,
    from: add,
    fromTo: (target: any, _from: any, vars: any, at: number) => add(target, vars, at),
  };
  build({ gsap: { set: () => {} }, tl, q });
  const of = (selector: string) => tweens.filter((tween) => q(selector).includes(tween.target));
  return { tweens, of };
};

const endOf = (tween: { vars: any; at: number }) => {
  const frames = Array.isArray(tween.vars.keyframes) ? tween.vars.keyframes : [];
  return tween.at + frames.reduce((sum: number, frame: any) => sum + frame.duration, tween.vars.duration ?? 0);
};

const SCENES = [
  { name: "mail", component: "ProductArtMail", build: buildMailTimeline },
  { name: "sites", component: "ProductArtSites", build: buildSitesTimeline },
];

test("pathOffsets puts the part on the route start first and on the route end last", () => {
  const [route] = sceneParts("ProductArtMail");
  const offsets = pathOffsets(route, { x: 100, y: 30 }, 4);
  assert.equal(offsets.length, 5);
  assert.deepEqual(offsets[0], { x: -100, y: -30 });
  assert.deepEqual(offsets[4], { x: 0, y: -30 });
});

test("pathOffsets samples the route evenly", () => {
  const [route] = sceneParts("ProductArtMail");
  assert.deepEqual(pathOffsets(route, { x: 0, y: 0 }, 4).map((offset) => offset.x), [0, 25, 50, 75, 100]);
});

test("typingKeyframes spends exactly the given time on the line", () => {
  const frames = typingKeyframes([8, 16, 24, 32], 0.8, 190);
  assert.equal(frames.length, 4);
  assert.ok(Math.abs(frames.reduce((sum, frame) => sum + frame.duration, 0) - 0.8) < 1e-9);
  assert.deepEqual(frames.slice(0, 3).map((frame) => frame.width), [8, 16, 24]);
});

test("typingKeyframes ends on the full line, whatever width was measured", () => {
  assert.equal(typingKeyframes([8, 16, 24, 32], 0.8, 190)[3].width, 190);
});

test("pointerShift maps the box centre to zero and its corners to minus and plus one", () => {
  const box = { left: 100, top: 50, width: 200, height: 100 };
  assert.deepEqual(pointerShift({ x: 200, y: 100 }, box), { x: 0, y: 0 });
  assert.deepEqual(pointerShift({ x: 100, y: 50 }, box), { x: -1, y: -1 });
  assert.deepEqual(pointerShift({ x: 300, y: 150 }, box), { x: 1, y: 1 });
});

test("pointerShift clamps a pointer that is outside the box", () => {
  const box = { left: 100, top: 50, width: 200, height: 100 };
  assert.deepEqual(pointerShift({ x: 900, y: -40 }, box), { x: 1, y: -1 });
});

test("a drawing on screen while the server-rendered page hydrates counts as already on show", () => {
  assert.equal(alreadyOnShow({ hydrating: true, top: 300, viewport: 900 }), true);
});

test("a drawing below the fold is not on show yet", () => {
  assert.equal(alreadyOnShow({ hydrating: true, top: 1200, viewport: 900 }), false);
});

test("after a client-side navigation nothing has been shown before the scripts ran", () => {
  assert.equal(alreadyOnShow({ hydrating: false, top: 300, viewport: 900 }), false);
});

for (const { name, component, build } of SCENES) {
  test(`${name}: the timeline finds every part it animates in the scene`, () => {
    const q = selectIn(sceneParts(component));
    const missing: string[] = [];
    build({
      gsap,
      tl: gsap.timeline({ paused: true }),
      q: (selector: string) => {
        const found = q(selector);
        if (!found.length) missing.push(selector);
        return found;
      },
    });
    assert.deepEqual(missing, []);
  });

  test(`${name}: scrolled to the end, the scene is the finished picture again`, () => {
    const { parts, tl } = stage(component, build);
    const hidden = hiddenAtRest();
    tl.progress(1);
    for (const part of parts) {
      const drawn = ![...part.classes].some((className) => hidden.has(className));
      assert.equal(shown(part), drawn, `${label(part)} should ${drawn ? "be visible" : "stay hidden"}`);
      if (drawn) assert.deepEqual(poseOf(part), [0, 0, 1, 1, 0, 0], label(part));
    }
  });

  test(`${name}: scrolling back returns every part to its opening state`, () => {
    const { parts, tl } = stage(component, build);
    const opening = stateOf(parts);
    tl.progress(1);
    assert.notDeepEqual(stateOf(parts), opening, "the timeline moves the scene");
    tl.progress(0);
    assert.deepEqual(stateOf(parts), opening);
  });
}

test("mail opens on an empty, unsealed envelope with no letters in sight", () => {
  const { q } = stage("ProductArtMail", buildMailTimeline);
  for (const id of MAIL_ROUTES) assert.equal(shown(q(`.pa-letter--${id}`)[0]), false, `letter ${id}`);
  assert.equal(shown(q(".pa-flap-open")[0]), true, "the flap is raised");
  assert.equal(shown(q(".pa-flap-closed")[0]), false, "the flap is not closed yet");
  assert.equal(shown(q(".pa-seal")[0]), false, "no seal yet");
  assert.equal(shown(q(".pa-burst")[0]), false, "no burst yet");
});

test("sites opens on an empty page with an empty prompt and the caret waiting", () => {
  const { q } = stage("ProductArtSites", buildSitesTimeline);
  for (const id of SITE_BLOCKS) assert.equal(shown(q(`.pa-block--${id}`)[0]), false, `block ${id}`);
  assert.equal(Number(q(".pa-type-window")[0].getAttribute("width")), 0, "nothing is typed yet");
  assert.equal(shown(q(".pa-caret")[0]), true, "the caret is waiting");
  assert.equal(shown(q(".pa-live")[0]), false, "the site is not live yet");
  for (const ring of [".pa-send-ring", ".pa-ripple", ".pa-shine"]) {
    assert.equal(shown(q(ring)[0]), false, `${ring} has not fired yet`);
  }
});

test("the typed prompt ends up fully revealed", () => {
  const { q, tl } = stage("ProductArtSites", buildSitesTimeline);
  tl.progress(1);
  assert.equal(Number(q(".pa-type-window")[0].getAttribute("width")), 190);
});

test("the caret never leaves the prompt window, even for a line wider than it", () => {
  const { of } = record("ProductArtSites", buildSitesTimeline, { chars: 4, charWidth: 100 });
  const typing = of(".pa-caret").find((tween) => Array.isArray(tween.vars.keyframes));
  assert.ok(typing, "the caret follows the typing");
  assert.ok(Math.max(...typing.vars.keyframes.map((frame: any) => frame.x)) <= 190);
});

test("letters leave their addresses one after another", () => {
  const { of } = record("ProductArtMail", buildMailTimeline);
  const departures = MAIL_ROUTES.map((id) => Math.min(...of(`.pa-letter--${id}`).map((tween) => tween.at)));
  for (let i = 1; i < departures.length; i += 1) assert.ok(departures[i] > departures[i - 1], MAIL_ROUTES[i]);
});

test("the envelope is sealed only after the last letter has landed", () => {
  const { of } = record("ProductArtMail", buildMailTimeline);
  const landed = Math.max(...of(".pa-letter").map(endOf));
  const [seal] = of(".pa-seal");
  assert.ok(seal, "the seal is animated");
  assert.ok(seal.at >= landed, `seal at ${seal.at}, last letter lands at ${landed}`);
});

test("site blocks launch only after the prompt has been typed", () => {
  const { of } = record("ProductArtSites", buildSitesTimeline);
  const [typing] = of(".pa-type-window");
  assert.ok(typing, "the prompt is typed");
  assert.equal(typing.vars.keyframes.length, 4, "one frame per character");
  for (const id of SITE_BLOCKS) {
    const launch = Math.min(...of(`.pa-block--${id}`).map((tween) => tween.at));
    assert.ok(launch >= endOf(typing), id);
  }
});

test("the cursor presses Publish only after every block has landed", () => {
  const { of } = record("ProductArtSites", buildSitesTimeline);
  const landed = Math.max(...[...of(".pa-block"), ...of(".pa-flash")].map(endOf));
  const [press] = of(".pa-publish");
  assert.ok(press, "Publish is pressed");
  assert.ok(press.at >= landed, `press at ${press.at}, last block lands at ${landed}`);
});
