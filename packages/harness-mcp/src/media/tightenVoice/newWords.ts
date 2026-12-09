import type { WordTimings } from "@yumekit/project";
import type { TimeSpan } from "@yumekit/render";
import type { HarnessContext } from "../../context.js";
import type { HarnessFailure, Outcome } from "../../results.js";
import { wordsInFrames } from "../assetFiles.js";
import { fileWordsOf } from "../registerAlignWords.js";
import { tightenedWordsOf } from "./tightenedWords.js";

export async function newWordsOf(options: {
  context: HarnessContext;
  assetId: string;
  wordsFile: string | undefined;
  cuts: TimeSpan[];
  speed: number;
  seconds: number;
}): Promise<Outcome<WordTimings | undefined, HarnessFailure>> {
  const { context } = options;
  const { framesPerSecond } = context.store.read().project;
  if (options.wordsFile !== undefined) {
    const read = await fileWordsOf({
      path: options.wordsFile,
      durationSeconds: options.seconds,
    });
    return read.ok
      ? {
          ok: true,
          value: wordsInFrames({ words: read.value, framesPerSecond }),
        }
      : read;
  }
  const words = await context.store.readAssetWords(options.assetId);
  return {
    ok: true,
    value: words.ok
      ? tightenedWordsOf({
          words: words.value,
          cuts: options.cuts,
          speed: options.speed,
          framesPerSecond,
        })
      : undefined,
  };
}

export function wordsLineOf(options: {
  hasWords: boolean;
  wordsFile: string | undefined;
}): string {
  if (!options.hasWords) return "";
  return options.wordsFile === undefined
    ? " Its word timings moved with the cuts and the speed."
    : ` Its word timings come from ${options.wordsFile}.`;
}
