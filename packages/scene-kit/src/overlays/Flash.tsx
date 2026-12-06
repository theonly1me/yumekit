import { useFrame, useSceneContext } from "@yumekit/scene";
import type { ReactNode } from "react";
import { flashOpacityOf } from "./flashOpacity.js";

export function Flash(props: {
  at: number;
  seconds?: number;
  color?: string;
}): ReactNode {
  const frame = useFrame();
  const { framesPerSecond } = useSceneContext();
  const opacity = flashOpacityOf({
    frame,
    framesPerSecond,
    at: props.at,
    seconds: props.seconds ?? 0.15,
  });
  if (opacity === 0) return null;
  return (
    <div
      data-overlay="flash"
      style={{
        position: "absolute",
        inset: 0,
        background: props.color ?? "#ffffff",
        opacity,
        pointerEvents: "none",
      }}
    />
  );
}
