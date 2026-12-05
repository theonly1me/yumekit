import type { ReactNode } from "react";
import {
  easeOutCubic,
  isShown,
  percentOf,
  progressOf,
  useOverlayTime,
} from "./overlayTime.js";

export function DrawnBox(props: {
  x: number;
  y: number;
  width: number;
  height: number;
  at: number;
  until?: number;
  drawSeconds?: number;
  color?: string;
  thickness?: number;
}): ReactNode {
  const { seconds, unit } = useOverlayTime();
  if (!isShown({ seconds, at: props.at, until: props.until })) return null;
  const drawn = easeOutCubic(
    progressOf({
      seconds,
      at: props.at,
      lengthSeconds: props.drawSeconds ?? 0.45,
    }),
  );
  const thickness = (props.thickness ?? 0.9) * unit;
  return (
    <svg
      data-overlay="drawn-box"
      style={{
        position: "absolute",
        left: percentOf(props.x),
        top: percentOf(props.y),
        width: percentOf(props.width),
        height: percentOf(props.height),
        overflow: "visible",
      }}
    >
      <rect
        x="0"
        y="0"
        width="100%"
        height="100%"
        rx={thickness * 1.5}
        pathLength={1}
        fill="none"
        stroke={props.color ?? "#e0242b"}
        strokeWidth={thickness}
        strokeLinecap="round"
        strokeDasharray="1 1"
        strokeDashoffset={1 - drawn}
        opacity={drawn > 0.01 ? 1 : 0}
      />
    </svg>
  );
}
