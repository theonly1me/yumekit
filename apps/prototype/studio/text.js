import { framesPerSecond } from "./frames.js";

export function escapeText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function timeText(frames) {
  const seconds = Math.max(0, frames) / framesPerSecond;
  const minutes = Math.floor(seconds / 60);
  const rest = (seconds - minutes * 60).toFixed(1).padStart(4, "0");
  return `${minutes}:${rest}`;
}

export function secondsText(frames) {
  return `${(frames / framesPerSecond).toFixed(1)} s`;
}

export function dollarsText(dollars) {
  return `$${dollars.toFixed(2)}`;
}

export function countText(options) {
  const { count, one, many } = options;
  return `${count} ${count === 1 ? one : many}`;
}

export function rangeText(range) {
  return `${timeText(range.start)} to ${timeText(range.end)}`;
}
