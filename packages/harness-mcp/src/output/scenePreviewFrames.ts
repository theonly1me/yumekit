import type { ProjectSnapshot } from "@yumekit/project";
import type { HarnessFailure, Outcome } from "../results.js";
import {
  largestPictureCount,
  pickedFramesOf,
  type RangeInput,
} from "./previewTimes.js";

const sceneAloneSeconds = 3;
const settledShare = 0.75;

function sceneAloneFrames(framesPerSecond: number): {
  durationFrames: number;
  frame: number;
} {
  const durationFrames = Math.round(framesPerSecond * sceneAloneSeconds);
  return {
    durationFrames,
    frame: Math.min(
      durationFrames - 1,
      Math.round(durationFrames * settledShare),
    ),
  };
}

function longestClipFrames(options: {
  snapshot: ProjectSnapshot;
  outputId: string;
  sceneIds: string[];
}): number {
  const timeline = options.snapshot.timelines.find(
    (candidate) => candidate.outputId === options.outputId,
  );
  const lengths = (timeline?.tracks ?? []).flatMap((track) =>
    track.kind === "scene"
      ? track.clips
          .filter((clip) => options.sceneIds.includes(clip.sceneId))
          .map((clip) => clip.sceneStartFrame + clip.durationFrames)
      : [],
  );
  return Math.max(0, ...lengths);
}

export function scenePreviewFramesOf(options: {
  snapshot: ProjectSnapshot;
  outputId: string;
  sceneIds: string[];
  frame: number | undefined;
  atSeconds: number[] | undefined;
  range: RangeInput | undefined;
}): Outcome<{ durationFrames: number; frames: number[] }, HarnessFailure> {
  const { snapshot, sceneIds } = options;
  const sceneAlone = sceneAloneFrames(snapshot.project.framesPerSecond);
  const picked = pickedFramesOf({
    atSeconds: options.atSeconds,
    range: options.range,
    framesPerSecond: snapshot.project.framesPerSecond,
  });
  if (!picked.ok) return picked;
  if (picked.value === undefined) {
    const { durationFrames } = sceneAlone;
    return {
      ok: true,
      value: {
        durationFrames,
        frames: [
          Math.min(durationFrames - 1, options.frame ?? sceneAlone.frame),
        ],
      },
    };
  }
  if (options.frame !== undefined) {
    return {
      ok: false,
      failure: {
        kind: "invalid-input",
        message: "Give frame, at_seconds, or range, not two of them.",
        hint: "Use at_seconds or range for times of the scene, or frame for one frame.",
      },
    };
  }
  if (picked.value.length * sceneIds.length > largestPictureCount) {
    return {
      ok: false,
      failure: {
        kind: "too-many-pictures",
        message: `${String(sceneIds.length)} scenes at ${String(picked.value.length)} times make ${String(picked.value.length * sceneIds.length)} pictures, more than ${String(largestPictureCount)}.`,
        hint: "Give fewer scenes or fewer times in one call, or use contact_sheet for many times of the video.",
      },
    };
  }
  const frames = picked.value;
  return {
    ok: true,
    value: {
      durationFrames: Math.max(
        sceneAlone.durationFrames,
        longestClipFrames({ ...options }),
        Math.max(...frames) + 1,
      ),
      frames,
    },
  };
}
