import { easeInOutCubic, progressOf } from "./overlayTime.js";

export interface ScrollStop {
  at: number;
  top: number;
}

export function scrollTopOf(options: {
  stops: ScrollStop[];
  seconds: number;
  easeSeconds: number;
  largestTop: number;
}): number {
  const ordered = [...options.stops].sort(
    (...[first, second]) => first.at - second.at,
  );
  let top = ordered[0]?.top ?? 0;
  for (const stop of ordered.slice(1)) {
    const moved = easeInOutCubic(
      progressOf({
        seconds: options.seconds,
        at: stop.at,
        lengthSeconds: options.easeSeconds,
      }),
    );
    top += (stop.top - top) * moved;
  }
  return Math.min(Math.max(0, top), Math.max(0, options.largestTop));
}
