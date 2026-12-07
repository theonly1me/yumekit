import type { HarnessContext } from "../../context.js";
import type { HarnessFailure, Outcome } from "../../results.js";
import { readWordsFile } from "../wordsFile/index.js";
import { sharedWordAnchorsOf, type Anchor } from "./anchors.js";

export interface AnchorWish {
  anchors: { clip_seconds: number; voice_seconds: number }[] | undefined;
  clipWordsFile: string | undefined;
  voiceAssetId: string;
  clipSeconds: number;
  framesPerSecond: number;
}

export async function anchorsOf(options: {
  context: HarnessContext;
  wish: AnchorWish;
}): Promise<Outcome<Anchor[], HarnessFailure>> {
  const { context, wish } = options;
  if (wish.anchors !== undefined) {
    return {
      ok: true,
      value: wish.anchors.map((anchor) => ({
        clipSeconds: anchor.clip_seconds,
        voiceSeconds: anchor.voice_seconds,
      })),
    };
  }
  if (wish.clipWordsFile === undefined) {
    return {
      ok: false,
      failure: {
        kind: "clip-words-missing",
        message:
          "The tool needs the times of the words in the clip, or anchors.",
        hint: "Give clip_words_file with a transcription of the clip, or give anchors: pairs of a time in the clip and the time of the same word in the voice.",
      },
    };
  }
  const voiceWords = await context.store.readAssetWords(wish.voiceAssetId);
  if (!voiceWords.ok) {
    return {
      ok: false,
      failure: {
        kind: "voice-has-no-words",
        message: `The voice "${wish.voiceAssetId}" has no word timings.`,
        hint: `Call align_words with asset_id "${wish.voiceAssetId}" first, or give anchors.`,
      },
    };
  }
  const clipWords = await readWordsFile({
    path: wish.clipWordsFile,
    durationSeconds: wish.clipSeconds,
  });
  if (!clipWords.ok) return clipWords;
  return {
    ok: true,
    value: sharedWordAnchorsOf({
      clipWords: clipWords.value.map((word) => ({
        text: word.text,
        startSeconds: word.start_seconds,
      })),
      voiceWords: voiceWords.value.words.map((word) => ({
        text: word.text,
        startSeconds: word.startFrame / wish.framesPerSecond,
      })),
    }),
  };
}
