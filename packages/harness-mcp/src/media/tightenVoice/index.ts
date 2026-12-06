import { rm } from "node:fs/promises";
import { join } from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { tightenSpeech } from "@yumekit/render";
import { z } from "zod";
import { applyEditsResult } from "../../applyEditsResult.js";
import type { HarnessContext } from "../../context.js";
import { idInput } from "../../inputs.js";
import { findAsset } from "../../lookups.js";
import { renderFailureOf } from "../../output/renderFailures.js";
import { assetIdInUse } from "../../realMaterial/addMaterialAsset.js";
import { failureResult, successResult } from "../../results.js";
import { assetFilesFolder, projectFileOf } from "../assetFiles.js";
import { importedMediaOf } from "../importedMedia.js";
import { wordsFileDescription } from "../wordsFile/index.js";
import { newWordsOf, wordsLineOf } from "./newWords.js";
import { sourceWithoutCostOf } from "./tightenedWords.js";

const tightenVoiceInput = {
  asset_id: idInput("The id of the speech asset to tighten."),
  new_asset_id: idInput(
    "The id of the new, tighter speech asset. Default: the asset id followed by -tight.",
  ).optional(),
  longest_pause_seconds: z
    .number()
    .min(0.1)
    .max(3)
    .optional()
    .describe(
      "The longest pause to keep, in seconds. A longer pause gets this length. Default 0.45, the pace of a short that keeps moving. Use 0.6 to 0.8 for a calm film.",
    ),
  words_file: z
    .string()
    .min(1)
    .optional()
    .describe(
      `Only when the first word timings were an estimate: word timings of the new, tighter audio. ${wordsFileDescription}`,
    ),
  silence_db: z
    .number()
    .min(-70)
    .max(-20)
    .optional()
    .describe(
      "The level in dBFS under which the voice counts as a pause. Default -40. Use -50 for a quiet voice, so the ends of soft words stay.",
    ),
};

type TightenVoiceInput = z.infer<z.ZodObject<typeof tightenVoiceInput>>;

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
  const longestPauseSeconds = input.longest_pause_seconds ?? 0.45;
  const target = join(
    assetFilesFolder(context.store.folder),
    `${newAssetId}.wav`,
  );
  const tightened = await tightenSpeech({
    file: join(context.store.folder, asset.file),
    target,
    longestPauseSeconds,
    silenceDecibels: input.silence_db ?? -40,
  });
  if (!tightened.ok) return failureResult(renderFailureOf(tightened.failure));
  const { cuts, originalSeconds, seconds } = tightened.value;
  if (cuts.length === 0) {
    await rm(target, { force: true });
    return successResult({
      line: `"${input.asset_id}" has no pause longer than ${String(longestPauseSeconds)} seconds, so nothing changed.`,
      data: { asset_id: input.asset_id, cut_count: 0 },
    });
  }
  const { framesPerSecond } = snapshot.project;
  const imported = await importedMediaOf({
    file: target,
    extension: ".wav",
    kind: "audio",
    framesPerSecond,
  });
  if (!imported.ok) {
    await rm(target, { force: true });
    return failureResult(imported.failure);
  }
  const words = await newWordsOf({
    context,
    assetId: input.asset_id,
    wordsFile: input.words_file,
    cuts,
    seconds,
  });
  if (!words.ok) {
    await rm(target, { force: true });
    return failureResult(words.failure);
  }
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
    line: `"${newAssetId}" is "${input.asset_id}" with ${String(cuts.length)} long pauses cut to ${String(longestPauseSeconds)} seconds: ${originalSeconds.toFixed(1)} to ${seconds.toFixed(1)} seconds, at the same speed.${wordsLineOf({ hasWords: words.value !== undefined, wordsFile: input.words_file })} Put it in place of the old voice with replace_narration and asset_id "${newAssetId}".`,
    data: {
      asset_id: newAssetId,
      from_asset_id: input.asset_id,
      cut_count: cuts.length,
      original_seconds: Math.round(originalSeconds * 100) / 100,
      seconds: Math.round(seconds * 100) / 100,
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
      "Shorten the long pauses of a speech asset, at the same speed, and add the result as a new speech asset. Each pause longer than longest_pause_seconds gets that length. The word timings move with each cut, so captions and word cues stay on their words. They are as exact as the first timings: when those were an estimate of import_asset, give words_file, or call align_words with replace_estimate on the new asset. The first asset stays. Then put the new voice in place with replace_narration and asset_id. Use it when a voice reads slowly, or when the video must be shorter. It costs nothing.",
    inputSchema: tightenVoiceInput,
    run: ({ input }) => tightenVoice({ context, input }),
  });
}
