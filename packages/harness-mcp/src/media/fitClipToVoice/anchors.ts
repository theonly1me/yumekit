import type { RetimeSpan } from "@yumekit/render";

export interface Anchor {
  clipSeconds: number;
  voiceSeconds: number;
}

export interface TimedWord {
  text: string;
  startSeconds: number;
}

export interface FitPlan {
  spans: RetimeSpan[];
  voiceStartSeconds: number;
  slowestRate: number;
  fastestRate: number;
  anchorCount: number;
  cutCount: number;
  slowVoiceSeconds: number[];
}

export const slowestGoodRate = 0.6;
export const fastestGoodRate = 1.4;
const closestAnchorsSeconds = 0.6;

function rateOf(span: RetimeSpan): number {
  return (span.toSeconds - span.fromSeconds) / span.outSeconds;
}

function withPausesCut(span: RetimeSpan): RetimeSpan {
  if (rateOf(span) <= fastestGoodRate) return span;
  return {
    fromSeconds: span.toSeconds - span.outSeconds,
    toSeconds: span.toSeconds,
    outSeconds: span.outSeconds,
  };
}

function keyOf(text: string): string {
  return text.toLowerCase().replaceAll(/[^\p{L}\p{N}]/gu, "");
}

export function sharedWordAnchorsOf(options: {
  clipWords: TimedWord[];
  voiceWords: TimedWord[];
}): Anchor[] {
  const clip = options.clipWords.map((word) => keyOf(word.text));
  const voice = options.voiceWords.map((word) => keyOf(word.text));
  const lengths = Array.from(
    { length: clip.length + 1 },
    () => new Int32Array(voice.length + 1),
  );
  for (let clipIndex = clip.length - 1; clipIndex >= 0; clipIndex -= 1) {
    for (let voiceIndex = voice.length - 1; voiceIndex >= 0; voiceIndex -= 1) {
      const row = lengths[clipIndex];
      if (row === undefined) continue;
      row[voiceIndex] =
        clip[clipIndex] !== "" && clip[clipIndex] === voice[voiceIndex]
          ? (lengths[clipIndex + 1]?.[voiceIndex + 1] ?? 0) + 1
          : Math.max(
              lengths[clipIndex + 1]?.[voiceIndex] ?? 0,
              row[voiceIndex + 1] ?? 0,
            );
    }
  }
  const anchors: Anchor[] = [];
  let clipIndex = 0;
  let voiceIndex = 0;
  while (clipIndex < clip.length && voiceIndex < voice.length) {
    const clipWord = options.clipWords[clipIndex];
    const voiceWord = options.voiceWords[voiceIndex];
    if (
      clipWord !== undefined &&
      voiceWord !== undefined &&
      clip[clipIndex] !== "" &&
      clip[clipIndex] === voice[voiceIndex]
    ) {
      anchors.push({
        clipSeconds: clipWord.startSeconds,
        voiceSeconds: voiceWord.startSeconds,
      });
      clipIndex += 1;
      voiceIndex += 1;
    } else if (
      (lengths[clipIndex + 1]?.[voiceIndex] ?? 0) >=
      (lengths[clipIndex]?.[voiceIndex + 1] ?? 0)
    ) {
      clipIndex += 1;
    } else {
      voiceIndex += 1;
    }
  }
  return anchors;
}

function usableAnchorsOf(anchors: Anchor[]): Anchor[] {
  const sorted = anchors.toSorted(
    (...[first, second]) => first.clipSeconds - second.clipSeconds,
  );
  const usable: Anchor[] = [];
  for (const anchor of sorted) {
    const last = usable.at(-1);
    const isAfterLast =
      last === undefined ||
      (anchor.clipSeconds - last.clipSeconds >= closestAnchorsSeconds &&
        anchor.voiceSeconds - last.voiceSeconds >= closestAnchorsSeconds);
    if (isAfterLast) usable.push(anchor);
  }
  return usable;
}

export function fitPlanOf(options: {
  anchors: Anchor[];
  clipSeconds: number;
}): FitPlan | undefined {
  const anchors = usableAnchorsOf(
    options.anchors.filter(
      (anchor) =>
        anchor.clipSeconds >= 0 &&
        anchor.clipSeconds <= options.clipSeconds &&
        anchor.voiceSeconds >= 0,
    ),
  );
  const [first] = anchors;
  const last = anchors.at(-1);
  if (first === undefined || last === undefined || anchors.length < 2) {
    return undefined;
  }
  const headStart = Math.max(0, first.clipSeconds - first.voiceSeconds);
  const stretched = [...anchors.slice(1).entries()].map(([index, anchor]) => {
    const before = anchors[index] ?? first;
    return {
      voiceSeconds: before.voiceSeconds,
      span: {
        fromSeconds: before.clipSeconds,
        toSeconds: anchor.clipSeconds,
        outSeconds: anchor.voiceSeconds - before.voiceSeconds,
      },
    };
  });
  const middle = stretched.map((part) => withPausesCut(part.span));
  const rates = middle.map(rateOf);
  const head = first.clipSeconds - headStart;
  const tail = options.clipSeconds - last.clipSeconds;
  return {
    spans: [
      ...(head > 0
        ? [
            {
              fromSeconds: headStart,
              toSeconds: first.clipSeconds,
              outSeconds: head,
            },
          ]
        : []),
      ...middle,
      ...(tail > 0
        ? [
            {
              fromSeconds: last.clipSeconds,
              toSeconds: options.clipSeconds,
              outSeconds: tail,
            },
          ]
        : []),
    ],
    voiceStartSeconds: first.voiceSeconds - head,
    slowestRate: Math.min(...rates),
    fastestRate: Math.max(...rates),
    anchorCount: anchors.length,
    cutCount: stretched.filter((part) => rateOf(part.span) > fastestGoodRate)
      .length,
    slowVoiceSeconds: stretched
      .filter((part) => rateOf(part.span) < slowestGoodRate)
      .map((part) => part.voiceSeconds),
  };
}
