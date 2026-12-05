import type { ReactNode } from "react";
import {
  isShown,
  percentOf,
  popOf,
  progressOf,
  useOverlayTime,
} from "./overlayTime.js";

export const stickerTones = {
  red: { plate: "#e0242b", ink: "#ffffff" },
  yellow: { plate: "#ffd400", ink: "#111111" },
  white: { plate: "#ffffff", ink: "#111111" },
  black: { plate: "#111111", ink: "#ffffff" },
  blue: { plate: "#2f6bff", ink: "#ffffff" },
} as const;

export type StickerTone = keyof typeof stickerTones;

export function Sticker(props: {
  text: string;
  x: number;
  y: number;
  at: number;
  until?: number;
  tilt?: number;
  tone?: StickerTone;
  size?: number;
}): ReactNode {
  const { seconds, unit } = useOverlayTime();
  if (!isShown({ seconds, at: props.at, until: props.until })) return null;
  const tone = stickerTones[props.tone ?? "red"];
  const size = (props.size ?? 7) * unit;
  const scale = popOf(
    progressOf({ seconds, at: props.at, lengthSeconds: 0.22 }),
  );
  return (
    <div
      data-overlay="sticker"
      style={{
        position: "absolute",
        left: percentOf(props.x),
        top: percentOf(props.y),
        transform: `translate(-50%, -50%) rotate(${String(props.tilt ?? -6)}deg) scale(${String(scale)})`,
        background: tone.plate,
        color: tone.ink,
        font: `900 ${String(size)}px/1 Impact, "Arial Black", "Helvetica Neue", sans-serif`,
        letterSpacing: `${String(size * 0.03)}px`,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
        padding: `${String(size * 0.2)}px ${String(size * 0.45)}px`,
        border: `${String(size * 0.1)}px solid #ffffff`,
        boxShadow: `${String(size * 0.13)}px ${String(size * 0.13)}px 0 #000000`,
      }}
    >
      {props.text}
    </div>
  );
}
