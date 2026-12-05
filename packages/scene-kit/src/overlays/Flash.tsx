import type { ReactNode } from "react";
import { useOverlayTime } from "./overlayTime.js";

export function Flash(props: {
  at: number;
  seconds?: number;
  color?: string;
}): ReactNode {
  const { seconds } = useOverlayTime();
  const length = props.seconds ?? 0.15;
  const since = seconds - props.at;
  if (since < 0 || since >= length) return null;
  return (
    <div
      data-overlay="flash"
      style={{
        position: "absolute",
        inset: 0,
        background: props.color ?? "#ffffff",
        opacity: 1 - since / length,
        pointerEvents: "none",
      }}
    />
  );
}
