import { readFile } from "node:fs/promises";
import { isAbsolute } from "node:path";
import type { HarnessFailure, Outcome } from "../../results.js";
import { wordListOf, type FileWord } from "./wordListOf.js";

export type { FileWord } from "./wordListOf.js";

const lateWordToleranceSeconds = 0.5;
const millisecondsPerSecond = 1000;

export const wordsFileDescription =
  'The absolute path of a JSON file with word timings of this audio, for example the answer of a transcription: ElevenLabs Scribe ({"words":[{"text","type","start","end"}]}), OpenAI Whisper verbose_json (words or segments), Deepgram, AssemblyAI (milliseconds), or a plain list of {text, start, end} in seconds. Loading it is free.';

function inSeconds(options: {
  words: FileWord[];
  durationSeconds: number;
}): FileWord[] {
  const { words, durationSeconds } = options;
  const latestEnd = Math.max(...words.map((word) => word.end_seconds));
  const fitsInSeconds = latestEnd <= durationSeconds + lateWordToleranceSeconds;
  const fitsInMilliseconds =
    latestEnd / millisecondsPerSecond <=
    durationSeconds + lateWordToleranceSeconds;
  if (fitsInSeconds || !fitsInMilliseconds) return words;
  return words.map((word) => ({
    text: word.text,
    start_seconds: word.start_seconds / millisecondsPerSecond,
    end_seconds: word.end_seconds / millisecondsPerSecond,
  }));
}

function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

function wordsFileFailure(options: {
  kind: string;
  message: string;
}): Outcome<FileWord[], HarnessFailure> {
  return {
    ok: false,
    failure: {
      ...options,
      hint: "Give the absolute path of a JSON file with a list of words, each with its text and its start and end. The tool description lists the formats.",
    },
  };
}

async function textOf(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (isMissingFile(error)) return undefined;
    throw error;
  }
}

function jsonOf(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

export async function readWordsFile(options: {
  path: string;
  durationSeconds: number;
}): Promise<Outcome<FileWord[], HarnessFailure>> {
  const { path } = options;
  if (!isAbsolute(path)) {
    return wordsFileFailure({
      kind: "source-path-not-absolute",
      message: `"${path}" is not an absolute path.`,
    });
  }
  const text = await textOf(path);
  if (text === undefined) {
    return wordsFileFailure({
      kind: "words-file-not-found",
      message: `The file "${path}" does not exist.`,
    });
  }
  const json = jsonOf(text);
  if (!json.ok) {
    return wordsFileFailure({
      kind: "words-file-not-valid",
      message: `The file "${path}" is not JSON.`,
    });
  }
  const words = wordListOf(json.value);
  if (words.length === 0) {
    return wordsFileFailure({
      kind: "words-file-has-no-words",
      message: `The file "${path}" has no list of words with a text, a start, and an end.`,
    });
  }
  return {
    ok: true,
    value: inSeconds({ words, durationSeconds: options.durationSeconds }),
  };
}
