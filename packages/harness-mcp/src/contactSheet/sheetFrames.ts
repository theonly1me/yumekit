import type { Timeline } from "@yumekit/project";

export const mostSheetFrames = 60;

export function sheetFramesOf(options: {
  lengthFrames: number;
  framesPerSecond: number;
  everySeconds: number;
}): { frames: number[]; everySeconds: number } {
  const { lengthFrames, framesPerSecond } = options;
  const lengthSeconds = lengthFrames / framesPerSecond;
  const everySeconds = Math.max(
    options.everySeconds,
    Math.ceil((lengthSeconds / mostSheetFrames) * 10) / 10,
  );
  const frames: number[] = [];
  for (let step = 0; frames.length < mostSheetFrames; step += 1) {
    const frame = Math.round(step * everySeconds * framesPerSecond);
    if (frame >= lengthFrames) break;
    frames.push(frame);
  }
  return { frames, everySeconds };
}

export function framesAtSeconds(options: {
  seconds: number[];
  lengthFrames: number;
  framesPerSecond: number;
}): number[] {
  const lastFrame = Math.max(0, options.lengthFrames - 1);
  return options.seconds.map((time) =>
    Math.min(lastFrame, Math.round(time * options.framesPerSecond)),
  );
}

const settleSeconds = 0.25;
const framesBeforeExit = 2;

export function clipEdgeFramesOf(options: {
  timeline: Timeline;
  framesPerSecond: number;
  lengthFrames: number;
  fromFrame: number;
}): { frames: number[]; nextFromFrame: number | undefined } {
  const { framesPerSecond, lengthFrames, fromFrame } = options;
  const lastFrame = Math.max(0, lengthFrames - 1);
  const edges = options.timeline.tracks.flatMap((track) =>
    track.kind !== "scene" || track.off === true || track.role === "captions"
      ? []
      : track.clips.flatMap((clip) => {
          const exit = clip.startFrame + clip.durationFrames - framesBeforeExit;
          const entrance = Math.min(
            exit,
            clip.startFrame +
              (clip.transition?.durationFrames ?? 0) +
              Math.round(settleSeconds * framesPerSecond),
          );
          return [entrance, exit];
        }),
  );
  const frames = [...new Set(edges)]
    .map((frame) => Math.min(lastFrame, Math.max(0, frame)))
    .filter((frame) => frame >= fromFrame)
    .toSorted((...[first, second]) => first - second);
  const unique = [...new Set(frames)];
  const kept = unique.slice(0, mostSheetFrames);
  return {
    frames: kept,
    nextFromFrame: unique[mostSheetFrames],
  };
}
