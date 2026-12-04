export type PlaybackClock =
  { kind: "sound"; context: AudioContext } | { kind: "page" };

export interface PlaybackRun {
  startFrame: number;
  startSeconds: number;
  clock: PlaybackClock;
}

export const pageClock: PlaybackClock = { kind: "page" };

const soundLeadSeconds = 0.08;

function heardSoundSeconds(context: AudioContext): number {
  const { contextTime, performanceTime } = context.getOutputTimestamp();
  if (
    context.state !== "running" ||
    contextTime === undefined ||
    performanceTime === undefined ||
    performanceTime <= 0
  ) {
    return context.currentTime - context.baseLatency;
  }
  return contextTime + (performance.now() - performanceTime) / 1000;
}

export function heardSecondsOf(clock: PlaybackClock): number {
  return clock.kind === "sound"
    ? heardSoundSeconds(clock.context)
    : performance.now() / 1000;
}

export function isClockRunning(clock: PlaybackClock): boolean {
  return clock.kind === "page" || clock.context.state === "running";
}

export function runFrom(options: {
  startFrame: number;
  clock: PlaybackClock;
}): PlaybackRun {
  const { clock } = options;
  return {
    ...options,
    startSeconds:
      clock.kind === "sound"
        ? clock.context.currentTime + soundLeadSeconds
        : heardSecondsOf(clock),
  };
}

export function frameOfRun(options: {
  run: PlaybackRun;
  heardSeconds: number;
  framesPerSecond: number;
}): number {
  const { run } = options;
  const elapsedSeconds = Math.max(0, options.heardSeconds - run.startSeconds);
  return run.startFrame + Math.floor(elapsedSeconds * options.framesPerSecond);
}
