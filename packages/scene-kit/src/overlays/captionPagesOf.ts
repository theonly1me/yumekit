import type { WordCue } from "@yumekit/scene";

export interface CaptionPage {
  words: WordCue[];
  startSeconds: number;
  endSeconds: number;
}

const sentenceEnd = /[.!?]["')\]]*$/;

export function captionPagesOf(options: {
  words: WordCue[];
  wordsPerPage: number;
  holdSeconds: number;
}): CaptionPage[] {
  const groups: WordCue[][] = [];
  let current: WordCue[] = [];
  for (const word of options.words) {
    current.push(word);
    if (current.length >= options.wordsPerPage || sentenceEnd.test(word.text)) {
      groups.push(current);
      current = [];
    }
  }
  if (current.length > 0) groups.push(current);
  return groups.flatMap((...[group, groupIndex]) => {
    const [first] = group;
    const last = group.at(-1);
    if (first === undefined || last === undefined) return [];
    const nextStart = groups[groupIndex + 1]?.[0]?.startSeconds;
    const endSeconds = Math.min(
      nextStart ?? Number.POSITIVE_INFINITY,
      last.endSeconds + options.holdSeconds,
    );
    return [{ words: group, startSeconds: first.startSeconds, endSeconds }];
  });
}
