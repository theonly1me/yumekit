export interface SpokenText {
  sentText: string;
  words: { text: string; sentWordCount: number }[];
}

const wordParts = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u;

function sentFormOf(options: {
  word: string;
  pronunciations: Record<string, string>;
}): string {
  const [, before = "", core = "", after = ""] =
    wordParts.exec(options.word) ?? [];
  const spelling = options.pronunciations[core];
  return spelling === undefined ? options.word : `${before}${spelling}${after}`;
}

function wordsOf(text: string): string[] {
  return text.split(/\s+/).filter((word) => word !== "");
}

export function spokenTextOf(options: {
  text: string;
  pronunciations: Record<string, string>;
}): SpokenText {
  const sentForms = wordsOf(options.text).map((word) => ({
    word,
    sent: wordsOf(sentFormOf({ word, pronunciations: options.pronunciations })),
  }));
  return {
    sentText: sentForms.flatMap((form) => form.sent).join(" "),
    words: sentForms.map((form) => ({
      text: form.word,
      sentWordCount: form.sent.length,
    })),
  };
}
