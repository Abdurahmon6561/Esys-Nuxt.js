import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { onInteractionOrAfterLoad } from "../app/composables/deferredInit.js";

const withFakeDom = (readyState: string, run: (target: EventTarget) => void) => {
  const keys = ["window", "document"];
  const previous = keys.map((key) => Object.getOwnPropertyDescriptor(globalThis, key));
  const target = new EventTarget();
  Object.defineProperty(globalThis, "window", { configurable: true, value: target });
  Object.defineProperty(globalThis, "document", { configurable: true, value: { readyState } });
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    run(target);
  } finally {
    mock.timers.reset();
    keys.forEach((key, index) => {
      if (previous[index]) Object.defineProperty(globalThis, key, previous[index]!);
      else delete (globalThis as any)[key];
    });
  }
};

test("analytics loads on first interaction, once, without waiting for load", () => {
  withFakeDom("loading", (target) => {
    let calls = 0;
    onInteractionOrAfterLoad(() => { calls++; }, { delay: 6000 });
    target.dispatchEvent(new Event("touchstart"));
    target.dispatchEvent(new Event("load"));
    mock.timers.tick(6000);
    assert.equal(calls, 1);
  });
});

test("without interaction, analytics waits for load plus the delay", () => {
  withFakeDom("loading", (target) => {
    let calls = 0;
    onInteractionOrAfterLoad(() => { calls++; }, { delay: 6000 });
    mock.timers.tick(10000);
    assert.equal(calls, 0, "the delay starts only after the load event");
    target.dispatchEvent(new Event("load"));
    mock.timers.tick(5999);
    assert.equal(calls, 0);
    mock.timers.tick(1);
    assert.equal(calls, 1);
    target.dispatchEvent(new Event("pointerdown"));
    assert.equal(calls, 1, "a later interaction must not load it twice");
  });
});

test("an already loaded page arms the delay immediately and cancel stops everything", () => {
  withFakeDom("complete", (target) => {
    let calls = 0;
    onInteractionOrAfterLoad(() => { calls++; }, { delay: 6000 });
    mock.timers.tick(6000);
    assert.equal(calls, 1);
    const cancel = onInteractionOrAfterLoad(() => { calls++; }, { delay: 6000 });
    cancel();
    target.dispatchEvent(new Event("keydown"));
    mock.timers.tick(6000);
    assert.equal(calls, 1);
  });
});
