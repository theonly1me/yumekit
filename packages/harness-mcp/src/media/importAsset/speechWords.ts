import type { MediaToolResult } from "@yumekit/tools";
import type { HarnessFailure, Outcome } from "../../results.js";
import { speechSpanOf } from "../speechSpan.js";
import { spreadWords } from "../spreadWords.js";
import { wordsInFrames } from "../assetFiles.js";
import { readWordsFile } from "../wordsFile/index.js";

type WordTiming = NonNullable<MediaToolResult["words"]>[number];

interface SpeechWords {
  words: WordTiming[];
  estimated: boolean;
}

const lateWordToleranceSeconds = 0.5;

function badWordOf(options: {
  words: WordTiming[];
  durationSeconds: number;
}): WordTiming | undefined {
  const latest = options.durationSeconds + lateWordToleranceSeconds;
  return options.words.find(
    (word) =>
      word.end_seconds < word.start_seconds || word.end_seconds > latest,
  );
}

async function speechWordsOf(options: {
  text: string;
  given: WordTiming[] | undefined;
  path: string;
  durationSeconds: number;
}): Promise<Outcome<SpeechWords, HarnessFailure>> {
  const { given, durationSeconds } = options;
  if (given !== undefined) {
    const failure = checkedWordsOf({ words: given, durationSeconds });
    return failure === undefined
      ? { ok: true, value: { words: given, estimated: false } }
      : { ok: false, failure };
  }
  const span = await speechSpanOf(options.path);
  return {
    ok: true,
    value: {
      words: spreadWords({
        text: options.text,
        startSeconds: span?.startSeconds ?? 0,
        endSeconds: span?.endSeconds ?? durationSeconds,
      }),
      estimated: true,
    },
  };
}

export interface ImportedSpeech {
  spokenText: string;
  words: ReturnType<typeof wordsInFrames>;
  estimated: boolean;
}

export async function importedSpeechOf(options: {
  speech: { text: string; words?: WordTiming[] | undefined };
  path: string;
  durationFrames: number | undefined;
  framesPerSecond: number;
}): Promise<Outcome<ImportedSpeech, HarnessFailure>> {
  const { speech, framesPerSecond } = options;
  const timed = await speechWordsOf({
    text: speech.text,
    given: speech.words,
    path: options.path,
    durationSeconds: (options.durationFrames ?? 0) / framesPerSecond,
  });
  if (!timed.ok) return timed;
  return {
    ok: true,
    value: {
      spokenText: speech.text,
      words: wordsInFrames({ words: timed.value.words, framesPerSecond }),
      estimated: timed.value.estimated,
    },
  };
}

export async function givenSpeechOf(options: {
  speech: {
    text?: string | undefined;
    words?: WordTiming[] | undefined;
    words_file?: string | undefined;
  };
  durationSeconds: number;
}): Promise<
  Outcome<{ text: string; words: WordTiming[] | undefined }, HarnessFailure>
> {
  const { speech } = options;
  if (speech.words !== undefined && speech.words_file !== undefined) {
    return {
      ok: false,
      failure: {
        kind: "invalid-input",
        message: "speech has both words and words_file.",
        hint: "Give the word timings once: inline in words, or as a file in words_file.",
      },
    };
  }
  const fromFile =
    speech.words_file === undefined
      ? undefined
      : await readWordsFile({
          path: speech.words_file,
          durationSeconds: options.durationSeconds,
        });
  if (fromFile?.ok === false) return fromFile;
  const words = fromFile?.value ?? speech.words;
  const text = speech.text ?? words?.map((word) => word.text).join(" ");
  if (text === undefined) {
    return {
      ok: false,
      failure: {
        kind: "speech-text-missing",
        message: "speech needs text, words, or words_file.",
        hint: "Give the exact words that the audio speaks in text, or word timings in words or words_file.",
      },
    };
  }
  return { ok: true, value: { text, words } };
}

export function checkedWordsOf(options: {
  words: WordTiming[];
  durationSeconds: number;
}): HarnessFailure | undefined {
  const bad = badWordOf(options);
  return bad === undefined
    ? undefined
    : {
        kind: "words-not-valid",
        message: `The word "${bad.text}" runs from ${String(bad.start_seconds)} to ${String(bad.end_seconds)} seconds, outside the audio of ${options.durationSeconds.toFixed(2)} seconds.`,
        hint: "Give the word timings of this audio file in seconds, each end at or after its start, or leave words out to let yumekit estimate them.",
      };
}

export function speechLineOf(speech: ImportedSpeech): string {
  const count = String(speech.words.words.length);
  return speech.estimated
    ? `${count} word timings estimated from the sound.`
    : `${count} word timings from the service or the file.`;
}
