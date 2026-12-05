import type { ReactNode } from "react";
import {
  easeOutCubic,
  isShown,
  percentOf,
  progressOf,
  useOverlayTime,
} from "./overlayTime.js";

const directions = {
  left: { x: -1, y: 0, turn: "none" },
  right: { x: 1, y: 0, turn: "scaleX(-1)" },
  below: { x: 0, y: 1, turn: "rotate(-90deg)" },
  above: { x: 0, y: -1, turn: "rotate(90deg)" },
} as const;

export type PointerFrom = keyof typeof directions;

const arrowPath = "M0.8 5 H8.2 M5.2 2 L8.4 5 L5.2 8";

function Arrow(props: { size: number; color: string }): ReactNode {
  return (
    <svg width={props.size} height={props.size} viewBox="0 0 10 10">
      <path
        d={arrowPath}
        fill="none"
        stroke="#000000"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={arrowPath}
        fill="none"
        stroke={props.color}
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Pointer(props: {
  x: number;
  y: number;
  at: number;
  until?: number;
  from?: PointerFrom;
  symbol?: "hand" | "arrow";
  size?: number;
  color?: string;
}): ReactNode {
  const { seconds, unit } = useOverlayTime();
  if (!isShown({ seconds, at: props.at, until: props.until })) return null;
  const direction = directions[props.from ?? "left"];
  const size = (props.size ?? 12) * unit;
  const arrive = easeOutCubic(
    progressOf({ seconds, at: props.at, lengthSeconds: 0.3 }),
  );
  const tap =
    Math.sin(Math.max(0, seconds - props.at - 0.3) * Math.PI * 3) * 0.08;
  const distance = (1 - arrive) * 3 * size + tap * size;
  const offsetX =
    direction.x * distance -
    (direction.x === 0 ? size / 2 : direction.x > 0 ? 0 : size);
  const offsetY =
    direction.y * distance -
    (direction.y === 0 ? size / 2 : direction.y > 0 ? 0 : size);
  return (
    <div
      data-overlay="pointer"
      style={{
        position: "absolute",
        left: percentOf(props.x),
        top: percentOf(props.y),
        width: size,
        height: size,
        fontSize: size * 0.9,
        lineHeight: `${String(size)}px`,
        textAlign: "center",
        transform: `translate(${String(offsetX)}px, ${String(offsetY)}px)`,
        opacity: arrive,
      }}
    >
      <div style={{ transform: direction.turn }}>
        {props.symbol === "hand" ? (
          "\u{1F449}"
        ) : (
          <Arrow size={size} color={props.color ?? "#ffffff"} />
        )}
      </div>
    </div>
  );
}
