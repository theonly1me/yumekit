import type { ReactNode } from "react";
import { easeOutCubic, progressOf, useOverlayTime } from "./overlayTime.js";

export function Highlight(props: {
  at: number;
  sweepSeconds?: number;
  color?: string;
  ink?: string;
  children: ReactNode;
}): ReactNode {
  const { seconds } = useOverlayTime();
  const swept = easeOutCubic(
    progressOf({
      seconds,
      at: props.at,
      lengthSeconds: props.sweepSeconds ?? 0.3,
    }),
  );
  return (
    <span
      data-overlay="highlight"
      style={{
        backgroundImage: `linear-gradient(${props.color ?? "#ffd400"}, ${props.color ?? "#ffd400"})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${String(swept * 100)}% 100%`,
        color: swept > 0.5 && props.ink !== undefined ? props.ink : "inherit",
        padding: "0 0.15em",
        boxDecorationBreak: "clone",
        WebkitBoxDecorationBreak: "clone",
      }}
    >
      {props.children}
    </span>
  );
}
