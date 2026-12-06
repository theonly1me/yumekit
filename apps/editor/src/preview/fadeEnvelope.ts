import type { SoundStart } from "./soundStarts.js";

export interface GainPoint {
  atSeconds: number;
  gain: number;
}

export function fadeEnvelopeOf(options: {
  start: SoundStart;
  framesPerSecond: number;
  volume: number;
}): GainPoint[] {
  const { start, framesPerSecond, volume } = options;
  const { clip, whenSeconds } = start;
  const secondsOf = (frames: number) => frames / framesPerSecond;
  const clipSeconds = secondsOf(clip.durationFrames);
  const playedSeconds = start.offsetSeconds - secondsOf(clip.assetStartFrame);
  const fadeIn = Math.min(secondsOf(clip.fadeInFrames ?? 0), clipSeconds);
  const fadeOut = Math.min(secondsOf(clip.fadeOutFrames ?? 0), clipSeconds);
  const fadeOutStart = clipSeconds - fadeOut;
  const levelAt = (clipTime: number) =>
    volume *
    (fadeIn > 0 ? Math.min(1, clipTime / fadeIn) : 1) *
    (fadeOut > 0 ? Math.min(1, (clipSeconds - clipTime) / fadeOut) : 1);
  const turns = [fadeIn, fadeOutStart, clipSeconds].filter(
    (clipTime) => clipTime > playedSeconds,
  );
  return [playedSeconds, ...turns].map((clipTime) => ({
    atSeconds: whenSeconds + clipTime - playedSeconds,
    gain: Math.max(0, levelAt(clipTime)),
  }));
}
