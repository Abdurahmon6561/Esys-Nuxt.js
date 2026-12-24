// Scroll choreography for the own-products illustrations (HomeProductArt).
// The scene markup is the finished picture; every tween here runs toward it,
// so the drawing never depends on this file having run.
//
// Builders take { gsap, tl, q }: the timeline the component scrubs with
// scroll and a selector scoped to one scene. Positions are in timeline
// seconds, which the scrub maps onto scroll distance.

export const MAIL_ROUTES = ["sales", "info", "hr", "team"];
export const SITE_BLOCKS = ["nav", "copy", "photo", "tile-a", "tile-b"];

const CENTER = "50% 50%";
const MAIL = { first: 0.3, stagger: 0.5, flight: 1, drop: 0.4 };
const SITES = { typing: 0.9, launch: 1.1, stagger: 0.3, flight: 0.9, travel: 1.1 };

// Offsets that carry a part resting at `home` along `path`: the first puts it
// on the path start, the last on the path end.
export const pathOffsets = (path, home, steps = 16) => {
  const total = path.getTotalLength();
  return Array.from({ length: steps + 1 }, (_, i) => {
    const point = path.getPointAtLength((total * i) / steps);
    return { x: point.x - home.x, y: point.y - home.y };
  });
};

// One frame per typed character; `widths[i]` is the line width once character
// i is in. The last frame opens the whole line, because the widths may have
// been measured before the web font arrived.
export const typingKeyframes = (widths, duration, fullWidth) =>
  widths.map((width, i) => ({
    width: i === widths.length - 1 ? fullWidth : width,
    duration: duration / widths.length,
  }));

// Pointer position inside `box` as -1..1 on each axis, 0 at the centre.
export const pointerShift = (point, box) => {
  const axis = (value, start, size) => Math.min(1, Math.max(-1, ((value - start) / size) * 2 - 1));
  return { x: axis(point.x, box.left, box.width), y: axis(point.y, box.top, box.height) };
};

// True when a visitor may already be looking at the server-rendered drawing:
// the page is hydrating and the drawing starts above the bottom of the
// screen. Rewinding it to the opening state then would read as a glitch.
// After a client-side navigation the scripts run before the first paint, so
// nothing has been shown yet.
export const alreadyOnShow = ({ hydrating, top, viewport }) => Boolean(hydrating) && top < viewport;

const centerOf = (el) => {
  const box = el.getBBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

// A quick press: the part dips and springs back.
const press = (tl, target, at) =>
  tl
    .to(target, { scale: 0.84, duration: 0.09, ease: "power1.in" }, at)
    .to(target, { scale: 1, duration: 0.16, ease: "back.out(3)" }, at + 0.09);

// A ring that flashes on and spreads out to nothing. It rests invisible, so
// it is driven with to-tweens only: scrubbing back returns it to invisible.
const ripple = (tl, target, at, scale = 2.4) =>
  tl
    .to(target, { opacity: 0.8, duration: 0.05 }, at)
    .to(target, { opacity: 0, scale, duration: 0.5, ease: "power1.out" }, at + 0.05);

// Letters fly along their routes to the point above the envelope and drop in;
// the flap closes and the "@" seal is stamped on.
export const buildMailTimeline = ({ gsap, tl, q }) => {
  const envelope = q(".pa-catch");

  tl.from(
    q(".pa-chip"),
    { opacity: 0, scale: 0.6, transformOrigin: CENTER, duration: 0.3, stagger: 0.08, ease: "back.out(1.8)" },
    0,
  );

  MAIL_ROUTES.forEach((id, i) => {
    const [letter] = q(`.pa-letter--${id}`);
    const [trail] = q(`.pa-trail--${id}`);
    const offsets = pathOffsets(trail, centerOf(letter));
    const at = MAIL.first + i * MAIL.stagger;
    const landing = at + MAIL.flight + MAIL.drop;

    gsap.set(letter, {
      ...offsets[0],
      scale: 0.35,
      rotation: i % 2 ? 18 : -18,
      opacity: 0,
      transformOrigin: CENTER,
    });
    tl.from(trail, { strokeDashoffset: 1, duration: MAIL.flight, ease: "power1.inOut" }, at)
      .from(
        q(`.pa-chip--${id} .pa-chip-dot`),
        { scale: 0, transformOrigin: CENTER, duration: 0.25, ease: "back.out(3)" },
        at,
      )
      .to(letter, { opacity: 1, duration: 0.12 }, at)
      .to(letter, { scale: 1, rotation: 0, duration: MAIL.flight, ease: "power2.out" }, at)
      .to(
        letter,
        {
          keyframes: {
            x: offsets.map((offset) => offset.x),
            y: offsets.map((offset) => offset.y),
            easeEach: "none",
            ease: "power1.inOut",
          },
          duration: MAIL.flight,
        },
        at,
      )
      .to(letter, { x: 0, y: 0, duration: MAIL.drop, ease: "power2.in" }, at + MAIL.flight)
      // the envelope takes the weight of each letter
      .to(envelope, { y: 3, duration: 0.08, ease: "power1.out" }, landing)
      .to(envelope, { y: 0, duration: 0.3, ease: "back.out(3)" }, landing + 0.08);
  });

  const sealed = MAIL.first + (MAIL_ROUTES.length - 1) * MAIL.stagger + MAIL.flight + MAIL.drop + 0.1;
  const burst = q(".pa-burst");
  gsap.set(q(".pa-flap-open"), { opacity: 1 });
  gsap.set(burst, { scale: 0.5, transformOrigin: CENTER });

  tl.to(q(".pa-flap-open"), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.25, ease: "power1.in" }, sealed)
    .from(
      q(".pa-flap-closed"),
      { scaleY: 0, transformOrigin: "50% 0%", duration: 0.3, ease: "power2.out" },
      sealed + 0.25,
    )
    .from(
      q(".pa-seal"),
      { scale: 0, rotation: -70, transformOrigin: CENTER, duration: 0.45, ease: "back.out(2.2)" },
      sealed + 0.5,
    )
    .from(
      q(".pa-seal-glow"),
      { opacity: 0, scale: 0.4, transformOrigin: CENTER, duration: 0.5, ease: "power2.out" },
      sealed + 0.5,
    )
    .to(burst, { opacity: 1, scale: 1, duration: 0.15, ease: "power2.out" }, sealed + 0.7)
    .to(burst, { opacity: 0, scale: 1.4, duration: 0.35, ease: "power1.out" }, sealed + 0.85)
    .to({}, { duration: 0.2 });
};

// The prompt is typed and sent, page blocks fly out of the send button into
// their slots, and the cursor travels up to press Publish.
export const buildSitesTimeline = ({ gsap, tl, q }) => {
  const [text] = q(".pa-prompt-text");
  const [clip] = q(".pa-type-window");
  const [send] = q(".pa-send");
  const [cursor] = q(".pa-cursor");
  const caret = q(".pa-caret");
  const pointer = q(".pa-cursor-press");

  const full = Number(clip.getAttribute("width"));
  // +1 keeps the caret clear of the last glyph; a line never outgrows its window
  const widths = Array.from({ length: text.getNumberOfChars() }, (_, i) =>
    Math.min(text.getSubStringLength(0, i + 1) + 1, full),
  );
  const frames = typingKeyframes(widths, SITES.typing, full);
  const typed = (value) => ({ duration: SITES.typing / widths.length, ease: "steps(1)", ...value });

  gsap.set(clip, { attr: { width: 0 } });
  gsap.set(caret, { opacity: 1 });
  gsap.set(pointer, { transformOrigin: "0% 0%" });
  gsap.set([send, ...q(".pa-send-ring"), ...q(".pa-ripple"), ...q(".pa-publish")], { transformOrigin: CENTER });

  tl.to(clip, { keyframes: frames.map(({ width, duration }) => ({ attr: { width }, duration, ease: "steps(1)" })) }, 0)
    .to(caret, { keyframes: widths.map((width) => typed({ x: width })) }, 0)
    .to(caret, { opacity: 0, duration: 0.08 }, SITES.typing + 0.05);
  press(tl, pointer, SITES.typing + 0.05);
  press(tl, send, SITES.typing + 0.08);
  ripple(tl, q(".pa-send-ring"), SITES.typing + 0.15);

  const origin = centerOf(send);
  SITE_BLOCKS.forEach((id, i) => {
    const [block] = q(`.pa-block--${id}`);
    const flash = q(`.pa-block--${id} .pa-flash`);
    const home = centerOf(block);
    const at = SITES.launch + i * SITES.stagger;

    gsap.set(flash, { opacity: 1 });
    // different eases on each axis bend the flight into an arc
    tl.from(block, { x: origin.x - home.x, duration: SITES.flight, ease: "power1.inOut" }, at)
      .from(block, { y: origin.y - home.y, duration: SITES.flight, ease: "power3.out" }, at)
      .from(
        block,
        { scale: 0.08, rotation: i % 2 ? 14 : -14, transformOrigin: CENTER, duration: SITES.flight, ease: "power2.out" },
        at,
      )
      .from(block, { opacity: 0, duration: 0.12 }, at)
      .to(flash, { opacity: 0, duration: 0.4, ease: "power1.out" }, at + SITES.flight - 0.1);
  });

  const landed = SITES.launch + (SITE_BLOCKS.length - 1) * SITES.stagger + SITES.flight + 0.3;
  const tip = cursor.getBBox();
  const published = landed + 0.05;

  // the cursor waits on the send button and reaches Publish once the last block has settled
  gsap.set(cursor, { x: origin.x + 3 - tip.x, y: origin.y + 4 - tip.y });
  tl.to(cursor, { x: 0, duration: SITES.travel, ease: "power1.inOut" }, landed - SITES.travel)
    .to(cursor, { y: 0, duration: SITES.travel, ease: "power2.inOut" }, landed - SITES.travel);
  press(tl, pointer, published);
  press(tl, q(".pa-publish"), published + 0.03);
  ripple(tl, q(".pa-ripple"), published + 0.1, 2.6);
  // the site goes live: the address lights up and light sweeps the page
  const shine = q(".pa-shine");
  tl.from(q(".pa-live"), { scale: 0, transformOrigin: CENTER, duration: 0.35, ease: "back.out(3)" }, published + 0.15)
    .from(q(".pa-domain"), { opacity: 0.45, duration: 0.3 }, published + 0.15)
    .to(shine, { opacity: 1, duration: 0.1 }, published + 0.2)
    .to(shine, { x: 400, duration: 0.7, ease: "power1.inOut" }, published + 0.2)
    .to(shine, { opacity: 0, duration: 0.15 }, published + 0.75)
    .to({}, { duration: 0.2 });
};
