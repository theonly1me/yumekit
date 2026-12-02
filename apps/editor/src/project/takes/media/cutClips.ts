import { filmChaptersOf } from "../../../chapters/filmChapters.js";
import type { Snapshot } from "../../../engine/snapshot.js";
import { cutClipNameOf } from "../../../timeline/clipFacts.js";
import {
  mainSceneClipsOf,
  timelineOf,
} from "../../../timeline/timelineFacts.js";

export interface CutClip {
  clipId: string;
  name: string;
  seconds: number;
  endSeconds: number;
}

export function cutClipsOf(options: {
  snapshot: Snapshot;
  outputId: string;
  chapterId: string;
}): CutClip[] {
  const { snapshot } = options;
  const timeline = timelineOf({ snapshot, outputId: options.outputId });
  const film = filmChaptersOf({
    snapshot,
    clips: mainSceneClipsOf({ timeline, scenes: snapshot.scenes }),
  });
  const cards =
    film.chapters.find((chapter) => chapter.id === options.chapterId)?.cards ??
    [];
  const firstFrame = Math.min(...cards.map((card) => card.clip.startFrame));
  const framesPerSecond = snapshot.project.framesPerSecond;
  const secondsOf = (frame: number) =>
    Math.round(((frame - firstFrame) / framesPerSecond) * 10) / 10;
  return cards.map(({ clip }) => ({
    clipId: clip.id,
    name: cutClipNameOf({ snapshot, film, clip }),
    seconds: secondsOf(clip.startFrame),
    endSeconds: secondsOf(clip.startFrame + clip.durationFrames),
  }));
}

export function cutClipAt(options: {
  clips: readonly CutClip[];
  seconds: number;
}): CutClip | undefined {
  return options.clips.find(
    (clip) =>
      options.seconds >= clip.seconds && options.seconds < clip.endSeconds,
  );
}
