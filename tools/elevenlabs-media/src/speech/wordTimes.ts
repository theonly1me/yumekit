import type { SpokenText } from "./spokenText.ts";

export interface Alignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

export interface WordTiming {
  text: string;
  start_seconds: number;
  end_seconds: number;
}

interface TimeSpan {
  start: number;
  end: number;
}

function spokenWordSpansOf(alignment: Alignment): TimeSpan[] {
  const spans: TimeSpan[] = [];
  let current: TimeSpan | undefined;
  alignment.characters.forEach((...[character, index]) => {
    const start = alignment.character_start_times_seconds[index];
    const end = alignment.character_end_times_seconds[index];
    if (/^\s*$/.test(character) || start === undefined || end === undefined) {
      if (current !== undefined) spans.push(current);
      current = undefined;
      return;
    }
    current =
      current === undefined ? { start, end } : { start: current.start, end };
  });
  if (current !== undefined) spans.push(current);
  return spans;
}

export function wordTimesOf(options: {
  spoken: SpokenText;
  alignment: Alignment;
}): WordTiming[] | undefined {
  const spans = spokenWordSpansOf(options.alignment);
  const expected = options.spoken.words.reduce(
    (...[sum, word]) => sum + word.sentWordCount,
    0,
  );
  if (spans.length !== expected) return undefined;
  let next = 0;
  const words: WordTiming[] = [];
  for (const word of options.spoken.words) {
    const first = spans[next];
    const last = spans[next + word.sentWordCount - 1];
    next += word.sentWordCount;
    if (first === undefined || last === undefined) return undefined;
    words.push({
      text: word.text,
      start_seconds: first.start,
      end_seconds: last.end,
    });
  }
  return words;
}
