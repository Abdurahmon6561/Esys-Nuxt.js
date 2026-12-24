// Writes the mouse position inside an element onto it as --px / --py
// (-1..1, 0 at the centre), at most once per frame, so CSS can shift layers
// toward the cursor. Touch and pen input are ignored: they have no hover.
import { pointerShift } from "../utils/productArt.js";

export function usePointerShift() {
  let frame = 0;

  const onPointerMove = (event) => {
    if (event.pointerType !== "mouse" || frame) return;
    const el = event.currentTarget;
    const point = { x: event.clientX, y: event.clientY };
    frame = requestAnimationFrame(() => {
      frame = 0;
      const shift = pointerShift(point, el.getBoundingClientRect());
      el.style.setProperty("--px", shift.x.toFixed(3));
      el.style.setProperty("--py", shift.y.toFixed(3));
    });
  };

  const onPointerLeave = (event) => {
    cancelAnimationFrame(frame);
    frame = 0;
    event.currentTarget.style.removeProperty("--px");
    event.currentTarget.style.removeProperty("--py");
  };

  onBeforeUnmount(() => cancelAnimationFrame(frame));

  return { onPointerMove, onPointerLeave };
}
