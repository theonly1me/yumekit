import { rm } from "node:fs/promises";
import { join } from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { spliceAudio } from "@yumekit/render";
import { applyEditsResult } from "../../applyEditsResult.js";
import type { HarnessContext } from "../../context.js";
import { findAsset } from "../../lookups.js";
import { renderFailureOf } from "../../output/renderFailures.js";
import { assetIdInUse } from "../../realMaterial/addMaterialAsset.js";
import { failureResult } from "../../results.js";
import { assetFilesFolder, projectFileOf } from "../assetFiles.js";
import { importedMediaOf } from "../importedMedia.js";
import {
  replaceVoiceSpanInput,
  type ReplaceVoiceSpanInput,
} from "./replaceVoiceSpanInput.js";
import { fixedSourceOf, newWordsOf, patchFileOf } from "./splicePieces.js";
import { splicedWordsOf } from "./splicedWords.js";

function rounded(value: number | undefined): number | null {
  return value === undefined ? null : Math.round(value * 100) / 100;
}

async function replaceVoiceSpan(options: {
  context: HarnessContext;
  input: ReplaceVoiceSpanInput;
}): Promise<CallToolResult> {
  const { context, input } = options;
  const snapshot = context.store.read();
  const found = findAsset({ snapshot, assetId: input.asset_id });
  if (!found.ok) return failureResult(found.failure);
  const asset = found.value;
  if (asset.kind !== "audio") {
    return failureResult({
      kind: "asset-not-audio",
      message: `The asset "${input.asset_id}" is of kind ${asset.kind}. Only a voice can be fixed.`,
      hint: "Call list_assets with kind audio and use one of those ids.",
    });
  }
  if (input.end_seconds <= input.start_seconds) {
    return failureResult({
      kind: "invalid-value",
      message: `The part from ${String(input.start_seconds)} to ${String(input.end_seconds)} seconds ends before it starts.`,
      hint: "Give end_seconds after start_seconds. get_asset_words gives the time of each word.",
    });
  }
  const voiceSeconds =
    asset.durationFrames === undefined
      ? Number.POSITIVE_INFINITY
      : asset.durationFrames / snapshot.project.framesPerSecond;
  if (input.start_seconds >= voiceSeconds) {
    return failureResult({
      kind: "invalid-value",
      message: `The voice is ${voiceSeconds.toFixed(2)} seconds long, so nothing starts at ${String(input.start_seconds)} seconds.`,
      hint: "Give a start_seconds inside the voice. get_asset_words gives the time of each word.",
    });
  }
  const newAssetId = input.new_asset_id ?? `${input.asset_id}-fixed`;
  const inUse = assetIdInUse({ context, assetId: newAssetId });
  if (inUse !== undefined) return inUse;
  const patchFile = patchFileOf({ context, input });
  if (!patchFile.ok) return failureResult(patchFile.failure);
  const target = join(
    assetFilesFolder(context.store.folder),
    `${newAssetId}.wav`,
  );
  const spliced = await spliceAudio({
    file: join(context.store.folder, asset.file),
    patchFile: patchFile.value,
    target,
    startSeconds: input.start_seconds,
    endSeconds: input.end_seconds,
    fadeSeconds: (input.fade_ms ?? 15) / 1000,
  });
  if (!spliced.ok) return failureResult(renderFailureOf(spliced.failure));
  const result = spliced.value;
  const { framesPerSecond } = snapshot.project;
  const imported = await importedMediaOf({
    file: target,
    extension: ".wav",
    kind: "audio",
    framesPerSecond,
  });
  const newWords = await newWordsOf({
    context,
    input,
    patchSeconds: result.patchSeconds,
  });
  if (!imported.ok) {
    await rm(target, { force: true });
    return failureResult(imported.failure);
  }
  if (!newWords.ok) {
    await rm(target, { force: true });
    return failureResult(newWords.failure);
  }
  const earlier = await context.store.readAssetWords(input.asset_id);
  const hasWords = earlier.ok || newWords.value !== undefined;
  const words = splicedWordsOf({
    words: earlier.ok ? earlier.value : undefined,
    startSeconds: input.start_seconds,
    endSeconds: Math.min(input.end_seconds, result.originalSeconds),
    patchSeconds: result.patchSeconds,
    newWords: newWords.value ?? [],
    framesPerSecond,
  });
  const spokenText =
    newWords.value === undefined
      ? undefined
      : words.words.words.map((word) => word.text).join(" ");
  return applyEditsResult({
    store: context.store,
    edits: [
      {
        kind: "addAsset",
        asset: {
          id: newAssetId,
          kind: "audio",
          label: `${asset.label ?? input.asset_id}, fixed`.slice(0, 200),
          file: projectFileOf({
            projectFolder: context.store.folder,
            path: target,
          }),
          ...imported.value,
          source: fixedSourceOf({ source: asset.source, spokenText }),
        },
        ...(hasWords ? { words: words.words } : {}),
      },
    ],
    line: `"${newAssetId}" is "${input.asset_id}" with ${String(input.start_seconds)} to ${String(input.end_seconds)} seconds replaced by ${result.patchSeconds.toFixed(2)} seconds of new audio, at a gain of ${String(result.gainDecibels)} dB to match the level of the part it replaces: ${result.originalSeconds.toFixed(2)} to ${result.seconds.toFixed(2)} seconds. ${hasWords ? `${String(words.removedCount)} words of the old part are gone, ${String(newWords.value?.length ?? 0)} new words are in, and the later words moved.` : "It has no word timings."} Put it in place of the old voice with replace_narration and asset_id "${newAssetId}".`,
    data: {
      asset_id: newAssetId,
      from_asset_id: input.asset_id,
      original_seconds: rounded(result.originalSeconds),
      new_part_seconds: rounded(result.patchSeconds),
      seconds: rounded(result.seconds),
      old_part_level_db: rounded(result.spanLevelDecibels),
      new_part_level_db: rounded(result.patchLevelDecibels),
      gain_db: result.gainDecibels,
      removed_word_count: words.removedCount,
      new_word_count: newWords.value?.length ?? 0,
    },
  });
}

export function registerReplaceVoiceSpan(context: HarnessContext): void {
  context.tools.add({
    name: "replace_voice_span",
    description:
      "Fix one line of a speech asset with no new full take: replace start_seconds to end_seconds of the voice with new audio (new_audio_path or new_audio_asset_id), and add the result as a new speech asset. The new audio gets the level of the part it replaces, with short fades at each join. The words of the old part go. The new words come from new_words_file, new_text, or the word timings of new_audio_asset_id, and each later word moves by the change in length. The first asset stays. Then put the new voice in place with replace_narration and asset_id. get_asset_words gives the time of each word. It costs nothing.",
    inputSchema: replaceVoiceSpanInput,
    run: ({ input }) => replaceVoiceSpan({ context, input }),
  });
}
