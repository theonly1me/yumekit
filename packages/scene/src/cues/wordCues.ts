import type { SceneWord } from "../contract.js";

export interface WordCue {
  text: string;
  startSeconds: number;
  endSeconds: number;
}

export interface CueRequest {
  phrase: string;
  occurrence?: number;
  edge?: "start" | "end";
}

export interface WordCues {
  words: WordCue[];
  at: (request: string | CueRequest) => number;
}

function plainWord(text: string): string {
  return text.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

function phraseWords(phrase: string): string[] {
  return phrase
    .split(/\s+/)
    .map(plainWord)
    .filter((word) => word.length > 0);
}

function startsOfPhrase(options: {
  spoken: string[];
  wanted: string[];
}): number[] {
  const { spoken, wanted } = options;
  const starts: number[] = [];
  for (
    let startIndex = 0;
    startIndex + wanted.length <= spoken.length;
    startIndex += 1
  ) {
    const matches = wanted.every(
      (...[word, offset]) => spoken[startIndex + offset] === word,
    );
    if (matches) starts.push(startIndex);
  }
  return starts;
}

function missingPhraseError(options: {
  phrase: string;
  words: WordCue[];
  detail: string;
}): Error {
  const opening = options.words
    .slice(0, 12)
    .map((word) => word.text)
    .join(" ");
  return new Error(
    `The narration does not say "${options.phrase}"${options.detail}. It starts: "${opening}"`,
  );
}

export function wordCues(options: {
  words: SceneWord[];
  framesPerSecond: number;
  offsetSeconds?: number;
}): WordCues {
  const offset = options.offsetSeconds ?? 0;
  const words = options.words.map((word) => ({
    text: word.text,
    startSeconds: offset + word.startFrame / options.framesPerSecond,
    endSeconds: offset + word.endFrame / options.framesPerSecond,
  }));
  const spoken = words.map((word) => plainWord(word.text));
  return {
    words,
    at: (request) => {
      const cueOptions: CueRequest =
        typeof request === "string" ? { phrase: request } : request;
      const { phrase } = cueOptions;
      const wanted = phraseWords(phrase);
      if (wanted.length === 0) {
        throw new Error(`A cue needs at least one word, and got "${phrase}"`);
      }
      const occurrence = cueOptions.occurrence ?? 1;
      const startIndex = startsOfPhrase({ spoken, wanted })[occurrence - 1];
      const first = startIndex === undefined ? undefined : words[startIndex];
      const last =
        startIndex === undefined
          ? undefined
          : words[startIndex + wanted.length - 1];
      if (first === undefined || last === undefined) {
        throw missingPhraseError({
          phrase,
          words,
          detail: occurrence === 1 ? "" : ` ${String(occurrence)} times`,
        });
      }
      return cueOptions.edge === "end" ? last.endSeconds : first.startSeconds;
    },
  };
}
