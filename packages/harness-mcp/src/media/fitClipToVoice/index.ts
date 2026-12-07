import { join } from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { probeMedia, retimeVideo } from "@yumekit/render";
import { z } from "zod";
import { applyEditsResult } from "../../applyEditsResult.js";
import type { HarnessContext } from "../../context.js";
import { idInput } from "../../inputs.js";
import { findAsset } from "../../lookups.js";
import { renderFailureOf } from "../../output/renderFailures.js";
import { assetIdInUse } from "../../realMaterial/addMaterialAsset.js";
import { failureResult } from "../../results.js";
import { assetFilesFolder, projectFileOf } from "../assetFiles.js";
import { importedMediaOf } from "../importedMedia.js";
import { sourceWithoutCostOf } from "../tightenVoice/tightenedWords.js";
import { wordsFileDescription } from "../wordsFile/index.js";
import { anchorsOf } from "./anchorSource.js";
import {
  fastestGoodRate,
  fitPlanOf,
  slowestGoodRate,
  type FitPlan,
} from "./anchors.js";

const fitClipToVoiceInput = {
  clip_asset_id: idInput("The id of the video clip of a person who speaks."),
  voice_asset_id: idInput("The id of the speech asset to fit the clip to."),
  new_asset_id: idInput(
    "The id of the new clip. Default: the clip id followed by -fit.",
  ).optional(),
  clip_words_file: z
    .string()
    .min(1)
    .optional()
    .describe(
      `Word timings of the clip, so the tool can pair the words that the clip and the voice share. ${wordsFileDescription}`,
    ),
  anchors: z
    .array(
      z.strictObject({
        clip_seconds: z.number().min(0),
        voice_seconds: z.number().min(0),
      }),
    )
    .min(2)
    .optional()
    .describe(
      "Pairs of a time in the clip and the time in the voice where the same word starts. With anchors, the tool needs no word timings.",
    ),
};

type FitClipToVoiceInput = z.infer<z.ZodObject<typeof fitClipToVoiceInput>>;

const mostNamedMoments = 8;

function rateText(plan: FitPlan): string {
  const cuts =
    plan.cutCount === 0
      ? ""
      : ` ${String(plan.cutCount)} pauses of the clip would play faster than ${String(fastestGoodRate)}x, so the clip cuts their start.`;
  if (plan.slowVoiceSeconds.length === 0) return cuts;
  const moments = plan.slowVoiceSeconds
    .slice(0, mostNamedMoments)
    .map((seconds) => seconds.toFixed(1))
    .join(", ");
  return `${cuts} ${String(plan.slowVoiceSeconds.length)} parts play slower than ${String(slowestGoodRate)}x, so the motion can look odd there. They start at these seconds of the voice: ${moments}. Look at them with preview_frames.`;
}

async function fitClipToVoice(options: {
  context: HarnessContext;
  input: FitClipToVoiceInput;
}): Promise<CallToolResult> {
  const { context, input } = options;
  const snapshot = context.store.read();
  const clip = findAsset({ snapshot, assetId: input.clip_asset_id });
  if (!clip.ok) return failureResult(clip.failure);
  if (clip.value.kind !== "video") {
    return failureResult({
      kind: "asset-not-video",
      message: `The asset "${input.clip_asset_id}" is of kind ${clip.value.kind}. Only a video clip can be fitted.`,
      hint: "Call list_assets with kind video and use one of those ids.",
    });
  }
  const voice = findAsset({ snapshot, assetId: input.voice_asset_id });
  if (!voice.ok) return failureResult(voice.failure);
  if (voice.value.kind !== "audio") {
    return failureResult({
      kind: "asset-not-audio",
      message: `The asset "${input.voice_asset_id}" is of kind ${voice.value.kind}. The clip fits a voice.`,
      hint: "Call list_assets with kind audio and use one of those ids.",
    });
  }
  const newAssetId = input.new_asset_id ?? `${input.clip_asset_id}-fit`;
  const inUse = assetIdInUse({ context, assetId: newAssetId });
  if (inUse !== undefined) return inUse;
  const clipFile = join(context.store.folder, clip.value.file);
  const probed = await probeMedia({ file: clipFile });
  if (!probed.ok) return failureResult(renderFailureOf(probed.failure));
  const clipSeconds = probed.value.durationSeconds ?? 0;
  const { framesPerSecond } = snapshot.project;
  const anchors = await anchorsOf({
    context,
    wish: {
      anchors: input.anchors,
      clipWordsFile: input.clip_words_file,
      voiceAssetId: input.voice_asset_id,
      clipSeconds,
      framesPerSecond,
    },
  });
  if (!anchors.ok) return failureResult(anchors.failure);
  const plan = fitPlanOf({ anchors: anchors.value, clipSeconds });
  if (plan === undefined) {
    return failureResult({
      kind: "too-few-anchors",
      message: `The clip and the voice share ${String(anchors.value.length)} usable anchors. The tool needs 2 or more, in the same order, at least 0.6 seconds apart.`,
      hint: "Give anchors by hand: pairs of a time in the clip and the time in the voice where the same word starts.",
    });
  }
  const target = join(
    assetFilesFolder(context.store.folder),
    `${newAssetId}.mp4`,
  );
  const fitted = await retimeVideo({
    file: clipFile,
    target,
    spans: plan.spans,
    framesPerSecond,
  });
  if (!fitted.ok) return failureResult(renderFailureOf(fitted.failure));
  const imported = await importedMediaOf({
    file: target,
    extension: ".mp4",
    kind: "video",
    framesPerSecond,
  });
  if (!imported.ok) return failureResult(imported.failure);
  const voiceStartSeconds = Math.round(plan.voiceStartSeconds * 1000) / 1000;
  return applyEditsResult({
    store: context.store,
    edits: [
      {
        kind: "addAsset",
        asset: {
          id: newAssetId,
          kind: "video",
          label:
            `${clip.value.label ?? input.clip_asset_id}, fitted to ${input.voice_asset_id}`.slice(
              0,
              200,
            ),
          file: projectFileOf({
            projectFolder: context.store.folder,
            path: target,
          }),
          ...imported.value,
          source: sourceWithoutCostOf(clip.value.source),
        },
      },
    ],
    line: `"${newAssetId}" is "${input.clip_asset_id}" with its timing changed on ${String(plan.anchorCount)} anchors, so each anchor word comes when "${input.voice_asset_id}" says it. It has no sound. Start its clip ${String(voiceStartSeconds)} seconds after the start of the voice.${rateText(plan)}`,
    data: {
      asset_id: newAssetId,
      voice_start_seconds: voiceStartSeconds,
      anchor_count: plan.anchorCount,
      cut_count: plan.cutCount,
      slow_voice_seconds: plan.slowVoiceSeconds.map(
        (seconds) => Math.round(seconds * 100) / 100,
      ),
      slowest_rate: Math.round(plan.slowestRate * 100) / 100,
      fastest_rate: Math.round(plan.fastestRate * 100) / 100,
      ...(imported.value.durationFrames === undefined
        ? {}
        : { duration_frames: imported.value.durationFrames }),
    },
  });
}

export function registerFitClipToVoice(context: HarnessContext): void {
  context.tools.add({
    name: "fit_clip_to_voice",
    description:
      "Change the timing of a video clip of a person who speaks, so the mouth moves on the words of another recording of the same words, and add the result as a new silent video asset. The anchors come from the words that the clip and the voice share (give clip_words_file; the voice needs word timings), or from anchors that you give. Before the first anchor and after the last, the clip plays at its own speed. Between anchors, the speed changes so each anchor word lands on its time in the voice. A pause of the clip that would play faster than 1.4x gets a cut at its start. The result names where to start the clip, and the seconds of the voice where a part plays slower than 0.6x. The first clip stays. It costs nothing.",
    inputSchema: fitClipToVoiceInput,
    run: ({ input }) => fitClipToVoice({ context, input }),
  });
}
