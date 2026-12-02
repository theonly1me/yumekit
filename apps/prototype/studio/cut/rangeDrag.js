import { openComposer } from "../side/notes.js";
import { change, studio } from "../store.js";
import { rangeText } from "../text.js";
import { endDrag, startDrag } from "./dragState.js";
import { seek } from "./play.js";
import { pixelsOf } from "./timeline.js";

function drawRange(options) {
  const { lanes, range } = options;
  let overlay = lanes.querySelector(".range");
  if (overlay === null) {
    overlay = document.createElement("div");
    overlay.className = "range";
    lanes.append(overlay);
  }
  if (!(overlay instanceof HTMLElement)) return;
  overlay.style.left = `${pixelsOf(range.start)}px`;
  overlay.style.width = `${pixelsOf(range.end - range.start)}px`;
}

export function rangeDrag(options) {
  const { event, lanes, frame, frameAt } = options;
  const anchor = Math.round(frame);
  const startX = event.clientX;
  const state = { range: undefined };
  seek(anchor);
  lanes.setPointerCapture(event.pointerId);
  const onMove = (moveEvent) => {
    if (Math.abs(moveEvent.clientX - startX) < 4) return;
    startDrag();
    const other = Math.round(frameAt({ lanes, clientX: moveEvent.clientX }));
    state.range = {
      start: Math.min(anchor, other),
      end: Math.max(anchor, other),
    };
    drawRange({ lanes, range: state.range });
  };
  const onUp = () => {
    lanes.removeEventListener("pointermove", onMove);
    lanes.removeEventListener("pointerup", onUp);
    endDrag();
    if (state.range === undefined || state.range.end - state.range.start < 3) {
      change({ range: undefined });
      return;
    }
    const range = state.range;
    studio.range = range;
    studio.selection = { clipIds: [], shotId: undefined };
    openComposer({
      target: { kind: "range", start: range.start, end: range.end },
      label: rangeText(range),
    });
  };
  lanes.addEventListener("pointermove", onMove);
  lanes.addEventListener("pointerup", onUp);
}
