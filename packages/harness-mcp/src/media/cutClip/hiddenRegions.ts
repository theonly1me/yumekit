import type { HiddenRegion } from "@yumekit/render";
import type { HarnessFailure, Outcome } from "../../results.js";
import type { HideRegionInput } from "./cutClipInput.js";

export interface PictureSize {
  widthPixels: number;
  heightPixels: number;
}

function clampedRegionOf(options: {
  region: HideRegionInput;
  size: PictureSize;
}): HiddenRegion | undefined {
  const { region, size } = options;
  const right = Math.min(region.x + region.width, size.widthPixels);
  const bottom = Math.min(region.y + region.height, size.heightPixels);
  const width = right - region.x;
  const height = bottom - region.y;
  if (width < 2 || height < 2) return undefined;
  return {
    x: region.x,
    y: region.y,
    width,
    height,
    mode: region.mode,
    ...(region.start_seconds === undefined
      ? {}
      : { startSeconds: region.start_seconds }),
    ...(region.end_seconds === undefined
      ? {}
      : { endSeconds: region.end_seconds }),
  };
}

export function hiddenRegionsOf(options: {
  regions: HideRegionInput[];
  size: PictureSize;
}): Outcome<HiddenRegion[], HarnessFailure> {
  const { size } = options;
  const hidden: HiddenRegion[] = [];
  for (const [index, region] of options.regions.entries()) {
    const clamped = clampedRegionOf({ region, size });
    const isBackwards =
      region.start_seconds !== undefined &&
      region.end_seconds !== undefined &&
      region.end_seconds <= region.start_seconds;
    if (clamped === undefined || isBackwards) {
      return {
        ok: false,
        failure: {
          kind: "invalid-value",
          message: isBackwards
            ? `hide_regions[${String(index)}] ends before it starts.`
            : `hide_regions[${String(index)}] is outside the picture, which is ${String(size.widthPixels)} by ${String(size.heightPixels)} pixels.`,
          hint: "Give each rectangle in pixels of the source, inside the picture, with end_seconds after start_seconds.",
        },
      };
    }
    hidden.push(clamped);
  }
  return { ok: true, value: hidden };
}
