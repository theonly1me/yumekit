import type { CSSProperties, ReactNode } from "react";
import {
  easeOutCubic,
  isShown,
  progressOf,
  useOverlayTime,
} from "./overlayTime.js";

export const markKinds = ["strike", "underline", "x", "circle"] as const;
export type MarkKind = (typeof markKinds)[number];

interface MarkStroke {
  kind: MarkKind;
  drawn: number;
  color: string;
  thickness: number;
}

function lineStyleOf(stroke: MarkStroke): CSSProperties {
  const percent = Math.round(stroke.drawn * 100);
  return {
    textDecorationLine: stroke.kind === "strike" ? "line-through" : "underline",
    textDecorationColor: `color-mix(in srgb, ${stroke.color} ${String(percent)}%, transparent)`,
    textDecorationThickness: `${String(stroke.thickness)}px`,
    textDecorationSkipInk: "none",
    textUnderlineOffset: `${String(stroke.thickness * 0.6)}px`,
  };
}

function MarkDrawing(props: { stroke: MarkStroke }): ReactNode {
  const { kind, drawn, color, thickness } = props.stroke;
  const isCircle = kind === "circle";
  const shape = {
    pathLength: 1,
    fill: "none",
    stroke: color,
    strokeWidth: thickness,
    strokeLinecap: "round" as const,
    strokeDasharray: "1 1",
    strokeDashoffset: 1 - drawn,
    opacity: drawn > 0.01 ? 1 : 0,
  };
  return (
    <svg
      data-overlap="intended"
      aria-hidden="true"
      style={{
        position: "absolute",
        left: isCircle ? "-12%" : 0,
        top: isCircle ? "-22%" : 0,
        width: isCircle ? "124%" : "100%",
        height: isCircle ? "144%" : "100%",
        overflow: "visible",
        pointerEvents: "none",
      }}
    >
      {isCircle ? (
        <ellipse cx="50%" cy="50%" rx="50%" ry="50%" {...shape} />
      ) : (
        <>
          <line x1="4%" y1="6%" x2="96%" y2="94%" {...shape} />
          <line x1="96%" y1="6%" x2="4%" y2="94%" {...shape} />
        </>
      )}
    </svg>
  );
}

export function Mark(props: {
  kind: MarkKind;
  at: number;
  until?: number;
  drawSeconds?: number;
  color?: string;
  thickness?: number;
  children: ReactNode;
}): ReactNode {
  const { seconds, unit } = useOverlayTime();
  const shown = isShown({ seconds, at: props.at, until: props.until });
  const stroke: MarkStroke = {
    kind: props.kind,
    drawn: shown
      ? easeOutCubic(
          progressOf({
            seconds,
            at: props.at,
            lengthSeconds: props.drawSeconds ?? 0.3,
          }),
        )
      : 0,
    color: props.color ?? "#e0242b",
    thickness: (props.thickness ?? 0.9) * unit,
  };
  const isLine = props.kind === "strike" || props.kind === "underline";
  return (
    <span
      data-mark={shown ? props.kind : undefined}
      style={{
        position: "relative",
        display: isLine ? "inline" : "inline-block",
        ...(isLine && shown ? lineStyleOf(stroke) : {}),
      }}
    >
      <span data-mark-target="">{props.children}</span>
      {!isLine && shown ? <MarkDrawing stroke={stroke} /> : null}
    </span>
  );
}
