export interface TimeSpan {
  startSeconds: number;
  endSeconds: number;
}

export function silencesOf(options: {
  log: string;
  durationSeconds: number;
}): TimeSpan[] {
  const starts = [...options.log.matchAll(/silence_start: (-?[\d.]+)/g)];
  const ends = [...options.log.matchAll(/silence_end: (-?[\d.]+)/g)];
  return starts.map((...[start, index]) => ({
    startSeconds: Math.max(0, Number(start[1])),
    endSeconds: Math.min(
      options.durationSeconds,
      Number(ends[index]?.[1] ?? options.durationSeconds),
    ),
  }));
}

export function pauseCutsOf(options: {
  silences: TimeSpan[];
  longestPauseSeconds: number;
}): TimeSpan[] {
  const kept = options.longestPauseSeconds / 2;
  return options.silences.flatMap((silence) =>
    silence.endSeconds - silence.startSeconds > options.longestPauseSeconds
      ? [
          {
            startSeconds: silence.startSeconds + kept,
            endSeconds: silence.endSeconds - kept,
          },
        ]
      : [],
  );
}

export function keptSpansOf(options: {
  cuts: TimeSpan[];
  durationSeconds: number;
}): TimeSpan[] {
  const kept: TimeSpan[] = [];
  let startSeconds = 0;
  for (const cut of options.cuts) {
    if (cut.startSeconds > startSeconds) {
      kept.push({ startSeconds, endSeconds: cut.startSeconds });
    }
    startSeconds = cut.endSeconds;
  }
  if (options.durationSeconds > startSeconds) {
    kept.push({ startSeconds, endSeconds: options.durationSeconds });
  }
  return kept;
}

export function secondsAfterCuts(options: {
  seconds: number;
  cuts: TimeSpan[];
}): number {
  let removed = 0;
  for (const cut of options.cuts) {
    if (options.seconds <= cut.startSeconds) break;
    removed += Math.min(options.seconds, cut.endSeconds) - cut.startSeconds;
  }
  return options.seconds - removed;
}
