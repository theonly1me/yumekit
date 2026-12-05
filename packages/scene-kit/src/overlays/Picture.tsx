import { useSceneContext } from "@yumekit/scene";
import type { ReactNode } from "react";
import {
  isShown,
  percentOf,
  popOf,
  progressOf,
  useOverlayTime,
} from "./overlayTime.js";

export function Picture(props: {
  assetId: string;
  x: number;
  y: number;
  width: number;
  at?: number;
  until?: number;
  tilt?: number;
  pop?: boolean;
  shadow?: boolean;
}): ReactNode {
  const { seconds, unit } = useOverlayTime();
  const { findAsset } = useSceneContext();
  const at = props.at ?? 0;
  const asset = findAsset(props.assetId);
  if (
    asset?.kind !== "image" ||
    !isShown({ seconds, at, until: props.until })
  ) {
    return null;
  }
  const scale =
    props.pop === true
      ? popOf(progressOf({ seconds, at, lengthSeconds: 0.25 }))
      : 1;
  return (
    <img
      data-overlay="picture"
      src={asset.url}
      alt=""
      style={{
        position: "absolute",
        left: percentOf(props.x),
        top: percentOf(props.y),
        width: percentOf(props.width),
        height: "auto",
        transform: `rotate(${String(props.tilt ?? 0)}deg) scale(${String(scale)})`,
        transformOrigin: "50% 50%",
        filter:
          props.shadow === true
            ? `drop-shadow(0 ${String(1.5 * unit)}px ${String(3 * unit)}px rgba(0,0,0,0.55))`
            : "none",
      }}
    />
  );
}
