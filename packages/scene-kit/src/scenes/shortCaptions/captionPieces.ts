import type { TimedWord } from "../captionPages.js";

export interface CaptionPiece {
  words: TimedWord[];
  startFrame: number;
  endFrame: number;
}

const sentenceEnd = /[.!?。！？]["')\]]*$/;

const clauseEnd = /[,;:]["')\]]*$/;

export function captionPiecesOf(options: {
  words: readonly TimedWord[];
  wordsPerCaption: number;
  maxCharacters: number;
  pauseFrames: number;
  holdFrames: number;
}): CaptionPiece[] {
  const groups: TimedWord[][] = [];
  let current: TimedWord[] = [];
  let characters = 0;
  for (const word of options.words) {
    const previous = current.at(-1);
    const pause =
      previous?.endFrame === undefined
        ? 0
        : word.startFrame - previous.endFrame;
    const grown =
      characters + (current.length === 0 ? 0 : 1) + word.text.length;
    if (
      current.length > 0 &&
      (grown > options.maxCharacters || pause >= options.pauseFrames)
    ) {
      groups.push(current);
      current = [];
      characters = 0;
    }
    current.push(word);
    characters += (current.length === 1 ? 0 : 1) + word.text.length;
    if (
      current.length >= options.wordsPerCaption ||
      sentenceEnd.test(word.text) ||
      clauseEnd.test(word.text)
    ) {
      groups.push(current);
      current = [];
      characters = 0;
    }
  }
  if (current.length > 0) groups.push(current);
  return groups.flatMap((...[group, index]) => {
    const [first] = group;
    const last = group.at(-1);
    if (first === undefined || last === undefined) return [];
    const nextStart = groups[index + 1]?.[0]?.startFrame;
    const spokenEnd = (last.endFrame ?? last.startFrame) + options.holdFrames;
    const endFrame = Math.min(nextStart ?? Number.POSITIVE_INFINITY, spokenEnd);
    return [
      {
        words: group,
        startFrame: first.startFrame,
        endFrame: Math.max(endFrame, first.startFrame + 1),
      },
    ];
  });
}

export function shownTextOf(word: string): string {
  return word.replace(/[,.;:]+$/u, "");
}

export function keyOf(word: string): string {
  return word
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
}
