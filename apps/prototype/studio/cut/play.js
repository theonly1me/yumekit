import { endFrame } from "../model/facts.js";
import { change, framesPerSecond, shownTimeline, studio } from "../store.js";
import { timeText } from "../text.js";
import { pixelsOf } from "./timeline.js";
import { viewerMarkup } from "./viewer.js";

export function refreshFrame() {
  const viewer = document.querySelector("[data-viewer]");
  if (viewer !== null) viewer.innerHTML = viewerMarkup();
  const playhead = document.querySelector(".playhead");
  if (playhead instanceof HTMLElement) {
    playhead.style.left = `${pixelsOf(studio.playhead)}px`;
  }
  const clock = document.querySelector("[data-clock]");
  if (clock !== null) {
    clock.innerHTML = `${timeText(studio.playhead)} <span>of ${timeText(endFrame(shownTimeline()))}</span>`;
  }
}

export function seek(frame) {
  studio.playhead = Math.max(
    0,
    Math.min(endFrame(shownTimeline()), Math.round(frame)),
  );
  refreshFrame();
}

export function togglePlay() {
  if (studio.playing) {
    change({ playing: false });
    return;
  }
  const end = endFrame(shownTimeline());
  if (studio.playhead >= end) studio.playhead = 0;
  change({ playing: true });
  let last = performance.now();
  const tick = (now) => {
    if (!studio.playing) return;
    studio.playhead += ((now - last) / 1000) * framesPerSecond;
    last = now;
    if (studio.playhead >= end) {
      studio.playhead = end;
      change({ playing: false });
      return;
    }
    refreshFrame();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
