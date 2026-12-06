import type { MusicCurve } from "@yumekit/render";

export interface SteadyFit {
  startSeconds: number;
  fit: number;
  swingDecibels: number;
  quietestSeconds: number;
  loudestSeconds: number;
  warnings: string[];
}

const smoothSteps = 4;

const fullSwingDecibels = 12;

const unevenSwingDecibels = 6;

function rounded(value: number): number {
  return Math.round(value * 100) / 100;
}

function smoothed(values: number[]): number[] {
  return values.map((...[, index]) => {
    const window = values.slice(index, index + smoothSteps);
    return window.reduce((...[sum, value]) => sum + value, 0) / window.length;
  });
}

function swingOf(values: number[]): number {
  return values.length === 0 ? 0 : Math.max(...values) - Math.min(...values);
}

export function steadyFitOf(options: {
  curve: MusicCurve;
  videoSeconds: number;
}): SteadyFit {
  const { curve } = options;
  const level = smoothed(curve.loudness);
  const steps = Math.max(
    1,
    Math.min(level.length, Math.ceil(options.videoSeconds / curve.stepSeconds)),
  );
  let best = { offset: 0, swing: Number.POSITIVE_INFINITY };
  const lastOffset = Math.max(0, level.length - steps);
  for (let offset = 0; offset <= lastOffset; offset += 1) {
    const swing = swingOf(level.slice(offset, offset + steps));
    if (swing < best.swing) best = { offset, swing };
  }
  const window = level.slice(best.offset, best.offset + steps);
  const secondsAt = (index: number) =>
    rounded((index + smoothSteps / 2) * curve.stepSeconds);
  const quietestSeconds = secondsAt(window.indexOf(Math.min(...window)));
  const loudestSeconds = secondsAt(window.indexOf(Math.max(...window)));
  const swingDecibels = rounded(swingOf(window));
  return {
    startSeconds: rounded(best.offset * curve.stepSeconds),
    fit: rounded(Math.max(0, 1 - swingDecibels / fullSwingDecibels)),
    swingDecibels,
    quietestSeconds,
    loudestSeconds,
    warnings: [
      ...(swingDecibels > unevenSwingDecibels
        ? [
            `The level moves ${String(Math.round(swingDecibels))} dB under the video, from its quietest at ${String(quietestSeconds)}s to its loudest at ${String(loudestSeconds)}s of the video. A voice over it can sound uneven.`,
          ]
        : []),
      ...(curve.lengthSeconds + 0.25 < options.videoSeconds
        ? [
            `The music (${String(curve.lengthSeconds)}s) is shorter than the video (${String(rounded(options.videoSeconds))}s), so it repeats.`,
          ]
        : []),
    ],
  };
}
