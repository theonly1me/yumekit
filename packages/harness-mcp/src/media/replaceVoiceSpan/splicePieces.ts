import { isAbsolute, join } from "node:path";
import type { AssetSource } from "@yumekit/project";
import type { HarnessContext } from "../../context.js";
import { findAsset } from "../../lookups.js";
import type { HarnessFailure, Outcome } from "../../results.js";
import { fileWordsOf } from "../registerAlignWords.js";
import { spreadWords } from "../spreadWords.js";
import { sourceWithoutCostOf } from "../tightenVoice/tightenedWords.js";
import type { FileWord } from "../wordsFile/index.js";
import type { ReplaceVoiceSpanInput } from "./replaceVoiceSpanInput.js";

const oneAudioFailure: HarnessFailure = {
  kind: "invalid-value",
  message: "Give new_audio_path or new_audio_asset_id, one of the two.",
  hint: "Give the absolute path of the new audio file, or the id of an audio asset of the project.",
};

export function patchFileOf(options: {
  context: HarnessContext;
  input: ReplaceVoiceSpanInput;
}): Outcome<string, HarnessFailure> {
  const { context, input } = options;
  const path = input.new_audio_path;
  const assetId = input.new_audio_asset_id;
  if (path !== undefined && assetId !== undefined) {
    return { ok: false, failure: oneAudioFailure };
  }
  if (path !== undefined) {
    return isAbsolute(path)
      ? { ok: true, value: path }
      : {
          ok: false,
          failure: {
            kind: "invalid-value",
            message: `new_audio_path "${path}" is not an absolute path.`,
            hint: "Give the absolute path of the new audio file.",
          },
        };
  }
  if (assetId === undefined) return { ok: false, failure: oneAudioFailure };
  const found = findAsset({ snapshot: context.store.read(), assetId });
  if (!found.ok) return found;
  return found.value.kind === "audio"
    ? { ok: true, value: join(context.store.folder, found.value.file) }
    : {
        ok: false,
        failure: {
          kind: "asset-not-audio",
          message: `The asset "${assetId}" is of kind ${found.value.kind}, not audio.`,
          hint: "Call list_assets with kind audio and use one of those ids.",
        },
      };
}

async function patchAssetWordsOf(options: {
  context: HarnessContext;
  assetId: string | undefined;
}): Promise<FileWord[] | undefined> {
  const { context, assetId } = options;
  if (assetId === undefined) return undefined;
  const words = await context.store.readAssetWords(assetId);
  if (!words.ok) return undefined;
  const { framesPerSecond } = context.store.read().project;
  return words.value.words.map((word) => ({
    text: word.text,
    start_seconds: word.startFrame / framesPerSecond,
    end_seconds: word.endFrame / framesPerSecond,
  }));
}

export async function newWordsOf(options: {
  context: HarnessContext;
  input: ReplaceVoiceSpanInput;
  patchSeconds: number;
}): Promise<Outcome<FileWord[] | undefined, HarnessFailure>> {
  const { context, input, patchSeconds } = options;
  if (input.new_words_file !== undefined) {
    return fileWordsOf({
      path: input.new_words_file,
      durationSeconds: patchSeconds,
    });
  }
  if (input.new_text === undefined) {
    return {
      ok: true,
      value: await patchAssetWordsOf({
        context,
        assetId: input.new_audio_asset_id,
      }),
    };
  }
  return {
    ok: true,
    value: spreadWords({
      text: input.new_text,
      startSeconds: 0,
      endSeconds: patchSeconds,
    }),
  };
}

export function fixedSourceOf(options: {
  source: AssetSource;
  spokenText: string | undefined;
}): AssetSource {
  const { source, spokenText } = options;
  const kept = sourceWithoutCostOf(source);
  if (spokenText === undefined || spokenText === "") return kept;
  if (kept.kind === "import") return { ...kept, spokenText };
  return kept.tool === "generate_speech"
    ? { ...kept, input: { ...kept.input, text: spokenText } }
    : kept;
}
