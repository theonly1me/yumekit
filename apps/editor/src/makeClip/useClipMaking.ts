import type { EngineClient } from "../engine/engineClient.js";
import type { SceneClip, Snapshot } from "../engine/snapshot.js";
import { useLeadMaking } from "../lead/useLeadMaking.js";
import type { ClipDraft } from "./ClipForm.js";
import type { ShapeOutputs } from "./clipOutputs.js";
import { stillOfScene } from "../parts/pictures/pictureFiles.js";
import { clipVariantsRequest, type ClipVariant } from "./clipVariants.js";
import { clipRequestOf, type MadeClip } from "./makeClip.js";
import {
  takesFirstPicture,
  takesLastPicture,
  type ModelChoice,
} from "./modelChoices.js";
import { assetOfScenePicture, type ScenePicture } from "./scenePicture.js";
import type { SettingValues } from "./settingValues.js";

export type FirstPicture =
  { kind: "scene" } | { kind: "asset"; assetId: string };

async function firstAssetOf(options: {
  client: EngineClient;
  snapshot: Snapshot;
  firstPicture: FirstPicture;
  scenePicture: ScenePicture;
  sceneName: string;
  otherOutput?: { id: string; sceneId: string } | undefined;
}): Promise<
  | { ok: true; assetId: string }
  | { ok: false; failure: { kind: string; message: string } }
> {
  const { firstPicture, scenePicture } = options;
  if (firstPicture.kind === "asset") {
    return { ok: true, assetId: firstPicture.assetId };
  }
  const picture =
    options.otherOutput === undefined
      ? scenePicture
      : await stillOfScene({
          client: options.client,
          outputId: options.otherOutput.id,
          sceneId: options.otherOutput.sceneId,
        });
  if (picture.kind !== "ready" && picture.kind !== "done") {
    return {
      ok: false,
      failure: {
        kind: "picture-not-ready",
        message:
          picture.kind === "failed"
            ? picture.message
            : "The picture of the scene is not ready.",
      },
    };
  }
  return assetOfScenePicture({
    client: options.client,
    blob: picture.blob,
    assets: options.snapshot.assets,
    name: options.sceneName,
    actId: crypto.randomUUID(),
  });
}

export function useClipMaking(options: {
  client: EngineClient;
  snapshot: Snapshot;
  groups: [ShapeOutputs, ...ShapeOutputs[]];
  target: SceneClip;
  sceneName: string;
  scenePicture: ScenePicture;
  onMade: () => Promise<void>;
}) {
  const { client, snapshot, groups, target } = options;
  const making = useLeadMaking<MadeClip>({
    client,
    onFinished: options.onMade,
  });

  const run = async (request: {
    choice: ModelChoice;
    values: SettingValues;
    draft: ClipDraft;
  }) => {
    const { choice, draft } = request;
    const takesPicture = takesFirstPicture(choice.model);
    const variants: ClipVariant[] = [];
    for (const [index, outputs] of groups.entries()) {
      const timeline = snapshot.timelines.find(
        (each) => each.outputId === outputs[0].id,
      );
      const sceneId =
        timeline?.tracks
          .flatMap((track) => (track.kind === "scene" ? track.clips : []))
          .find((clip) => clip.id === target.id)?.sceneId ?? target.sceneId;
      const first = takesPicture
        ? await firstAssetOf({
            ...options,
            firstPicture: draft.firstPicture,
            otherOutput:
              index === 0 ? undefined : { id: outputs[0].id, sceneId },
          })
        : undefined;
      if (first !== undefined && !first.ok) {
        making.fail(first.failure);
        return;
      }
      const { assetId, request: exact } = clipRequestOf({
        choice,
        prompt: draft.prompt.trim(),
        values: request.values,
        firstFrameAssetId: first?.assetId,
        lastFrameAssetId:
          takesPicture && takesLastPicture(choice.model)
            ? draft.lastFrameId
            : undefined,
        cameraMoveId: draft.cameraMoveId,
        referenceAssetIds: draft.referenceIds,
        outputs,
        assetPrefix: index === 0 ? "clip" : `clip-${String(index + 1)}`,
        clip: target,
        assets: snapshot.assets,
      });
      variants.push({ assetId, outputs, request: exact });
    }
    making.make(clipVariantsRequest({ variants, clip: target }));
  };

  const make = (request: Parameters<typeof run>[0]) => {
    if (making.phase.kind === "making") return;
    making.begin();
    run(request).catch((error: unknown) => {
      making.fail({ kind: "defect", message: String(error) });
    });
  };

  return {
    phase: making.phase,
    readiness: making.readiness,
    reset: making.reset,
    make,
  };
}
