import { rm } from "node:fs/promises";
import { join } from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { measureFileLoudness, tightenSpeech } from "@yumekit/render";
import { applyEditsResult } from "../../applyEditsResult.js";
import type { HarnessContext } from "../../context.js";
import { findAsset } from "../../lookups.js";
import { renderFailureOf } from "../../output/renderFailures.js";
import { assetIdInUse } from "../../realMaterial/addMaterialAsset.js";
import { failureResult, successResult } from "../../results.js";
import { assetFilesFolder, projectFileOf } from "../assetFiles.js";
import { importedMediaOf } from "../importedMedia.js";
import {
  loudnessData,
  loudnessText,
  pausesText,
  rounded,
} from "./loudnessReport.js";
import { newWordsOf, wordsLineOf } from "./newWords.js";
import { sourceWithoutCostOf } from "./tightenedWords.js";
import {
  loudnessTargetOf,
  tightenVoiceInput,
  type TightenVoiceInput,
} from "./tightenVoiceInput.js";

async function tightenVoice(options: {
  context: HarnessContext;
  input: TightenVoiceInput;
}): Promise<CallToolResult> {
  const { context, input } = options;
  const snapshot = context.store.read();
  const found = findAsset({ snapshot, assetId: input.asset_id });
  if (!found.ok) return failureResult(found.failure);
  const asset = found.value;
  if (asset.kind !== "audio") {
    return failureResult({
      kind: "asset-not-audio",
      message: `The asset "${input.asset_id}" is of kind ${asset.kind}. Only a voice can be tightened.`,
      hint: "Call list_assets with kind audio and use one of those ids.",
    });
  }
  const newAssetId = input.new_asset_id ?? `${input.asset_id}-tight`;
  const inUse = assetIdInUse({ context, assetId: newAssetId });
  if (inUse !== undefined) return inUse;
  const longestPauseSeconds = input.longest_pause_seconds ?? 0.35;
  const speed = input.speed ?? 1.06;
  const loudness = loudnessTargetOf(input);
  const source = join(context.store.folder, asset.file);
  const target = join(
    assetFilesFolder(context.store.folder),
    `${newAssetId}.wav`,
  );
  const tightened = await tightenSpeech({
    file: source,
    target,
    longestPauseSeconds,
    silenceDecibels: input.silence_db ?? -40,
    speed,
    loudness,
  });
  if (!tightened.ok) return failureResult(renderFailureOf(tightened.failure));
  const { cuts, originalSeconds, seconds } = tightened.value;
  if (cuts.length === 0 && speed === 1 && loudness === undefined) {
    await rm(target, { force: true });
    return successResult({
      line: `"${input.asset_id}" has no pause longer than ${String(longestPauseSeconds)} seconds, so nothing changed.`,
      data: { asset_id: input.asset_id, cut_count: 0 },
    });
  }
  const imported = await importedMediaOf({
    file: target,
    extension: ".wav",
    kind: "audio",
    framesPerSecond: snapshot.project.framesPerSecond,
  });
  const words = await newWordsOf({
    context,
    assetId: input.asset_id,
    wordsFile: input.words_file,
    cuts,
    speed,
    seconds,
  });
  if (!imported.ok) {
    await rm(target, { force: true });
    return failureResult(imported.failure);
  }
  if (!words.ok) {
    await rm(target, { force: true });
    return failureResult(words.failure);
  }
  const before = await measureFileLoudness(source);
  const after = tightened.value.loudness;
  return applyEditsResult({
    store: context.store,
    edits: [
      {
        kind: "addAsset",
        asset: {
          id: newAssetId,
          kind: "audio",
          label: `${asset.label ?? input.asset_id}, tightened`.slice(0, 200),
          file: projectFileOf({
            projectFolder: context.store.folder,
            path: target,
          }),
          ...imported.value,
          source: sourceWithoutCostOf(asset.source),
        },
        ...(words.value === undefined ? {} : { words: words.value }),
      },
    ],
    line: `"${newAssetId}" is "${input.asset_id}" ${pausesText({ cutCount: cuts.length, longestPauseSeconds })}, at ${String(speed)}x speed: ${originalSeconds.toFixed(2)} to ${seconds.toFixed(2)} seconds. Loudness: ${loudnessText(before)} before, ${loudnessText(after)} after.${wordsLineOf({ hasWords: words.value !== undefined, wordsFile: input.words_file })} Put it in place of the old voice with replace_narration and asset_id "${newAssetId}".`,
    data: {
      asset_id: newAssetId,
      from_asset_id: input.asset_id,
      cut_count: cuts.length,
      speed,
      original_seconds: rounded(originalSeconds),
      seconds: rounded(seconds),
      loudness_before: loudnessData(before),
      loudness_after: loudnessData(after),
      ...(imported.value.durationFrames === undefined
        ? {}
        : { duration_frames: imported.value.durationFrames }),
    },
  });
}

export function registerTightenVoice(context: HarnessContext): void {
  context.tools.add({
    name: "tighten_voice",
    description:
      "Tighten a speech asset and add the result as a new speech asset: cut each pause longer than longest_pause_seconds to that length, speed the voice up a little with the same pitch, and set its loudness. The defaults (pauses of 0.35 seconds, 1.06x, -14 LUFS) suit a short. The result gives the old and the new length and the loudness before and after. The word timings move with each cut and the speed, so captions and word cues stay on their words. They are as exact as the first timings: when those were an estimate of import_asset, give words_file, or call align_words with replace_estimate on the new asset. The first asset stays. Then put the new voice in place with replace_narration and asset_id. It costs nothing.",
    inputSchema: tightenVoiceInput,
    run: ({ input }) => tightenVoice({ context, input }),
  });
}
