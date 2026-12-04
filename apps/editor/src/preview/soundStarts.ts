import type { AudioClip } from "../engine/snapshot.js";
import type { PlaybackRun } from "./playbackClock.js";

export interface SoundStart {
  clip: AudioClip;
  whenSeconds: number;
  offsetSeconds: number;
  durationSeconds: number;
}

export function soundStartsOf(options: {
  clips: AudioClip[];
  run: Pick<PlaybackRun, "startFrame" | "startSeconds">;
  framesPerSecond: number;
  earliestSeconds: number;
}): SoundStart[] {
  const { run } = options;
  const secondsOf = (frames: number) => frames / options.framesPerSecond;
  return options.clips.flatMap((clip) => {
    const clipStart =
      run.startSeconds + secondsOf(clip.startFrame - run.startFrame);
    const clipEnd = clipStart + secondsOf(clip.durationFrames);
    const whenSeconds = Math.max(
      clipStart,
      run.startSeconds,
      options.earliestSeconds,
    );
    if (whenSeconds >= clipEnd) return [];
    return [
      {
        clip,
        whenSeconds,
        offsetSeconds:
          secondsOf(clip.assetStartFrame) + whenSeconds - clipStart,
        durationSeconds: clipEnd - whenSeconds,
      },
    ];
  });
}
