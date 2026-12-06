import type { SceneClip } from "../format/timeline.js";
import type { ClipChanges } from "./edit.js";

export function changedSceneClip(options: {
  clip: SceneClip;
  changes: Omit<
    ClipChanges,
    | "assetStartFrame"
    | "gainDecibels"
    | "assetId"
    | "fadeInFrames"
    | "fadeOutFrames"
  >;
}): SceneClip {
  const { transition, crop, ...timing } = options.changes;
  const {
    transition: current,
    crop: currentCrop,
    ...clip
  } = { ...options.clip, ...timing };
  const kept =
    transition === undefined
      ? current
      : transition.kind === "cut"
        ? undefined
        : transition;
  const keptCrop = crop === undefined ? currentCrop : (crop ?? undefined);
  return {
    ...clip,
    ...(kept === undefined ? {} : { transition: kept }),
    ...(keptCrop === undefined ? {} : { crop: keptCrop }),
  };
}
