import type { AudioClip, SceneClip, Track } from "../format/timeline.js";
import type { ProjectState } from "../format/state.js";
import { changeTrack, hasClip, type TrackChange } from "./clips.js";
import type { EditOfKind } from "./edit.js";
import { problem, type EditResult } from "./editFailure.js";

function splitScene(options: {
  clip: SceneClip;
  offset: number;
  newClipId: string;
}): [SceneClip, SceneClip] {
  const { clip, offset } = options;
  const later = { ...clip };
  delete later.transition;
  return [
    { ...clip, durationFrames: offset },
    {
      ...later,
      id: options.newClipId,
      startFrame: clip.startFrame + offset,
      durationFrames: clip.durationFrames - offset,
      sceneStartFrame: clip.sceneStartFrame + offset,
    },
  ];
}

function splitAudio(options: {
  clip: AudioClip;
  offset: number;
  newClipId: string;
}): [AudioClip, AudioClip] {
  const { clip, offset } = options;
  const { fadeInFrames, fadeOutFrames, ...rest } = clip;
  return [
    {
      ...rest,
      durationFrames: offset,
      ...(fadeInFrames === undefined ? {} : { fadeInFrames }),
    },
    {
      ...rest,
      ...(fadeOutFrames === undefined ? {} : { fadeOutFrames }),
      id: options.newClipId,
      startFrame: clip.startFrame + offset,
      durationFrames: clip.durationFrames - offset,
      assetStartFrame: clip.assetStartFrame + offset,
    },
  ];
}

function splitOnTrack(options: {
  track: Track;
  edit: EditOfKind<"splitClip">;
}): TrackChange {
  const { track, edit } = options;
  const clip = track.clips.find((candidate) => candidate.id === edit.clipId);
  const offset = edit.atFrame - (clip?.startFrame ?? 0);
  if (clip === undefined || offset <= 0 || offset >= clip.durationFrames) {
    return problem({
      kind: "invalid-value",
      message: `The frame ${String(edit.atFrame)} is not inside the clip "${edit.clipId}". Split at a frame after its first frame and before its end.`,
    });
  }
  const split = { offset, newClipId: edit.newClipId };
  if (track.kind === "scene") {
    return {
      ok: true,
      track: {
        ...track,
        clips: track.clips.flatMap((candidate) =>
          candidate.id === clip.id && "sceneId" in clip
            ? splitScene({ clip, ...split })
            : [candidate],
        ),
      },
    };
  }
  return {
    ok: true,
    track: {
      ...track,
      clips: track.clips.flatMap((candidate) =>
        candidate.id === clip.id && "assetId" in clip
          ? splitAudio({ clip, ...split })
          : [candidate],
      ),
    },
  };
}

export function splitClip(options: {
  state: ProjectState;
  edit: EditOfKind<"splitClip">;
}): EditResult {
  const { edit } = options;
  return changeTrack({
    state: options.state,
    outputId: edit.outputId,
    findTrack: hasClip(edit.clipId),
    missingMessage: `The clip "${edit.clipId}" does not exist in the timeline "${edit.outputId}".`,
    change: (track) => splitOnTrack({ track, edit }),
  });
}
