import { join } from "node:path";
import type { Asset } from "@yumekit/project";
import {
  cutClip,
  hidePictureRegions,
  type HiddenRegion,
} from "@yumekit/render";
import type { HarnessContext } from "../../context.js";
import { renderFailureOf } from "../../output/renderFailures.js";
import type { HarnessFailure, Outcome, StructuredData } from "../../results.js";
import { assetFilesFolder } from "../assetFiles.js";
import type { CutClipInput } from "./cutClipInput.js";
import { hiddenRegionsOf } from "./hiddenRegions.js";

export interface MadeCut {
  file: string;
  regionCount: number;
  labelPart: string;
  line: string;
  data: StructuredData;
}

interface CutRequest {
  context: HarnessContext;
  input: CutClipInput;
  from: Asset;
  file: string;
  newAssetId: string;
}

type CutOutcome = Outcome<MadeCut, HarnessFailure>;

function invalid(options: { message: string; hint: string }): CutOutcome {
  return { ok: false, failure: { kind: "invalid-value", ...options } };
}

function regionsOf(
  request: CutRequest,
): Outcome<HiddenRegion[], HarnessFailure> {
  const regions = request.input.hide_regions ?? [];
  if (regions.length === 0) return { ok: true, value: [] };
  const { widthPixels, heightPixels } = request.from;
  if (widthPixels === undefined || heightPixels === undefined) {
    return {
      ok: false,
      failure: {
        kind: "size-unknown",
        message: `The size of "${request.from.id}" is not known, so no part of it can be hidden.`,
        hint: "Import the file again with import_asset, then call cut_clip again.",
      },
    };
  }
  return hiddenRegionsOf({ regions, size: { widthPixels, heightPixels } });
}

function regionsText(count: number): string {
  return count === 0
    ? ""
    : ` ${String(count)} region${count === 1 ? " is" : "s are"} hidden.`;
}

export async function cutVideoAsset(request: CutRequest): Promise<CutOutcome> {
  const { context, input, from } = request;
  const { framesPerSecond } = context.store.read().project;
  if (input.start_seconds === undefined || input.end_seconds === undefined) {
    return invalid({
      message: "A clip of a video needs start_seconds and end_seconds.",
      hint: "Give the start and the end of the clip in seconds of the source.",
    });
  }
  const sourceSeconds =
    from.durationFrames === undefined
      ? Number.POSITIVE_INFINITY
      : from.durationFrames / framesPerSecond;
  const startSeconds = input.start_seconds;
  const endSeconds = Math.min(input.end_seconds, sourceSeconds);
  if (endSeconds - startSeconds < 1 / framesPerSecond) {
    return invalid({
      message: `The clip from ${String(startSeconds)} to ${String(endSeconds)} seconds has no frame. The source is ${sourceSeconds.toFixed(2)} seconds long.`,
      hint: "Give an end_seconds after start_seconds, inside the source.",
    });
  }
  const regions = regionsOf(request);
  if (!regions.ok) return regions;
  const keepSound = input.keep_sound ?? false;
  const cut = await cutClip({
    file: request.file,
    target: join(
      assetFilesFolder(context.store.folder),
      `${request.newAssetId}.mp4`,
    ),
    startSeconds,
    endSeconds,
    framesPerSecond,
    keepSound,
    regions: regions.value,
  });
  if (!cut.ok) return { ok: false, failure: renderFailureOf(cut.failure) };
  const seconds = Math.round(cut.value.seconds * 100) / 100;
  const endText =
    endSeconds < input.end_seconds
      ? ` The source ends at ${String(Math.round(endSeconds * 100) / 100)} seconds, so the clip ends there.`
      : "";
  return {
    ok: true,
    value: {
      file: cut.value.file,
      regionCount: regions.value.length,
      labelPart: `${String(startSeconds)} to ${String(endSeconds)} seconds`,
      line: `"${request.newAssetId}" is ${String(startSeconds)} to ${String(endSeconds)} seconds of "${from.id}": ${String(seconds)} seconds at ${String(framesPerSecond)} frames per second, ${keepSound ? "with its sound" : "with no sound"}.${endText}${regionsText(regions.value.length)} Check it with preview_assets.`,
      data: { start_seconds: startSeconds, end_seconds: endSeconds, seconds },
    },
  };
}

export async function hidePictureAsset(
  request: CutRequest,
): Promise<CutOutcome> {
  const { input } = request;
  if (
    input.start_seconds !== undefined ||
    input.end_seconds !== undefined ||
    input.keep_sound !== undefined
  ) {
    return invalid({
      message: `"${request.from.id}" is a picture, so it has no time and no sound.`,
      hint: "Leave out start_seconds, end_seconds, and keep_sound for a picture.",
    });
  }
  const hasTimedRegion = (input.hide_regions ?? []).some(
    (region) =>
      region.start_seconds !== undefined || region.end_seconds !== undefined,
  );
  if (hasTimedRegion || (input.hide_regions ?? []).length === 0) {
    return invalid({
      message: hasTimedRegion
        ? "A region of a picture has no time."
        : "A picture needs hide_regions, the parts to hide.",
      hint: "Give hide_regions with x, y, width, height, and mode, and no times.",
    });
  }
  const regions = regionsOf(request);
  if (!regions.ok) return regions;
  const hidden = await hidePictureRegions({
    file: request.file,
    target: join(
      assetFilesFolder(request.context.store.folder),
      `${request.newAssetId}.png`,
    ),
    regions: regions.value,
  });
  if (!hidden.ok)
    return { ok: false, failure: renderFailureOf(hidden.failure) };
  return {
    ok: true,
    value: {
      file: hidden.value.file,
      regionCount: regions.value.length,
      labelPart: "made safe",
      line: `"${request.newAssetId}" is "${request.from.id}" with ${String(regions.value.length)} region${regions.value.length === 1 ? "" : "s"} hidden. Check it with preview_assets.`,
      data: {},
    },
  };
}
