import type { Asset, SceneClip } from "../../engine/snapshot.js";
import {
  talkingClipRequest,
  type ToolStep,
  type ExactRequest,
} from "../../lead/exactRequests.js";
import type { ShapeOutputs } from "../clipOutputs.js";
import { placeSteps } from "../makeClip.js";
import type { ModelChoice } from "../modelChoices.js";
import { durationSettingName, type SettingValues } from "../settingValues.js";
import { uniqueAssetId } from "../toolCalls.js";
import type { SceneVoice, Speaker } from "./talkingFacts.js";

function toolInputOf(values: SettingValues): SettingValues {
  return Object.fromEntries(
    Object.entries(values).filter(([name]) => name !== durationSettingName),
  );
}

export function talkingRequestOf(options: {
  choice: ModelChoice;
  values: SettingValues;
  speaker: Speaker;
  voice: SceneVoice;
  outputs: ShapeOutputs;
  index: number;
  picture: Asset | undefined;
  imageChoice: ModelChoice | undefined;
  clip: SceneClip;
  assets: Asset[];
}): { assetId: string; request: ExactRequest } {
  const { choice, clip, voice, outputs } = options;
  const prefix =
    options.index === 0 ? "talking" : `talking-${String(options.index + 1)}`;
  const assetId = uniqueAssetId({
    base: `${prefix}-${clip.sceneId}`,
    assets: options.assets,
  });
  const [target] = outputs;
  const size = {
    width_pixels: target.widthPixels,
    height_pixels: target.heightPixels,
  };
  const pictureId =
    options.picture?.id ??
    uniqueAssetId({ base: `speaker-${assetId}`, assets: options.assets });
  const pictureSteps: ToolStep[] = [];
  if (options.picture === undefined) {
    if (options.imageChoice === undefined || options.speaker.kind !== "image")
      throw new Error("A talking clip needs a matching speaker picture.");
    pictureSteps.push({
      tool: "generate_asset",
      input: {
        asset_id: pictureId,
        capability: "image",
        server: options.imageChoice.server.server,
        model: options.imageChoice.model.id,
        reference_asset_ids: [options.speaker.assetId],
        input: {
          prompt: `Compose a full-frame shot of ${options.speaker.name} speaking to camera. Keep the person and setting from the reference. Frame the face for the ${String(target.widthPixels)} by ${String(target.heightPixels)} output.`,
          ...size,
        },
      },
    });
  }
  return {
    assetId,
    request: talkingClipRequest({
      speakerName: options.speaker.name,
      modelLabel: choice.model.label,
      aboutClipId: clip.id,
      steps: [
        ...pictureSteps,
        {
          tool: "generate_asset",
          input: {
            asset_id: assetId,
            capability: "talking-clip",
            server: choice.server.server,
            model: choice.model.id,
            input: { ...toolInputOf(options.values), ...size },
            media_asset_id: pictureId,
            voice_asset_id: voice.assetId,
            voice_part: {
              start_seconds: voice.startSeconds,
              duration_seconds: voice.lengthSeconds,
              lead_seconds: voice.leadSeconds,
            },
          },
        },
        ...placeSteps({
          assetId,
          clipId: clip.id,
          outputs,
          extra: {
            sound_gain_decibels: Math.min(0, voice.gainDecibels),
            quiet_voice: true,
          },
        }),
      ],
    }),
  };
}
