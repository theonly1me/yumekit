import type { ReactNode } from "react";
import { easeInOutCubic, progressOf, useOverlayTime } from "./overlayTime.js";

export function shakeOffset(options: {
  seconds: number;
  at: number;
  lengthSeconds: number;
  strength: number;
}): { x: number; y: number } {
  const since = options.seconds - options.at;
  if (since < 0 || since >= options.lengthSeconds) return { x: 0, y: 0 };
  const fade = 1 - since / options.lengthSeconds;
  return {
    x: Math.sin(since * 97) * options.strength * fade,
    y: Math.cos(since * 71) * options.strength * fade,
  };
}

export function Shake(props: {
  at: number;
  seconds?: number;
  strength?: number;
  children: ReactNode;
}): ReactNode {
  const { seconds, unit } = useOverlayTime();
  const offset = shakeOffset({
    seconds,
    at: props.at,
    lengthSeconds: props.seconds ?? 0.35,
    strength: (props.strength ?? 1.5) * unit,
  });
  return (
    <div
      data-overlay="shake"
      style={{
        position: "absolute",
        inset: 0,
        transform: `translate(${String(offset.x)}px, ${String(offset.y)}px)`,
      }}
    >
      {props.children}
    </div>
  );
}

export function SlowZoom(props: {
  from?: number;
  to?: number;
  startSeconds?: number;
  endSeconds: number;
  originX?: number;
  originY?: number;
  children: ReactNode;
}): ReactNode {
  const { seconds } = useOverlayTime();
  const start = props.startSeconds ?? 0;
  const moved = easeInOutCubic(
    progressOf({ seconds, at: start, lengthSeconds: props.endSeconds - start }),
  );
  const from = props.from ?? 1;
  const scale = from + ((props.to ?? 1.08) - from) * moved;
  return (
    <div
      data-overlay="slow-zoom"
      style={{
        position: "absolute",
        inset: 0,
        transform: `scale(${String(scale)})`,
        transformOrigin: `${String((props.originX ?? 0.5) * 100)}% ${String((props.originY ?? 0.5) * 100)}%`,
      }}
    >
      {props.children}
    </div>
  );
}
