import type { Output, SceneClip, Snapshot } from "../engine/snapshot.js";
import type { ExactRequest } from "../lead/exactRequests.js";
import type { MadeClip } from "./makeClip.js";

export interface ClipVariant {
  assetId: string;
  outputs: Output[];
  request: ExactRequest;
}

export function clipVariantsRequest(options: {
  variants: ClipVariant[];
  clip: SceneClip;
}) {
  const { variants, clip } = options;
  const [primary] = variants;
  if (primary === undefined) throw new Error("A clip needs an output.");
  const steps = variants.flatMap((variant) => variant.request.steps);
  return {
    exact: {
      ...primary.request,
      steps: [
        ...steps.filter((step) => step.tool !== "place_video"),
        ...steps
          .filter((step) => step.tool === "place_video")
          .map((step) =>
            variants.length === 1
              ? step
              : { ...step, input: { ...step.input, keep_clip_id: true } },
          ),
      ],
    },
    find: (snapshot: Snapshot) => {
      const made = variants.map((variant) =>
        madeClipOf({ snapshot, clip, ...variant }),
      );
      const [first] = made;
      return first === undefined || made.includes(undefined)
        ? undefined
        : { ...first, outputs: variants.flatMap((variant) => variant.outputs) };
    },
  };
}

function madeClipOf(options: {
  snapshot: Snapshot;
  assetId: string;
  clip: SceneClip;
  outputs: Output[];
}): MadeClip | undefined {
  const { snapshot, assetId } = options;
  const sceneId = snapshot.scenes.find(
    (scene) =>
      scene.source.kind === "kit" &&
      scene.source.component === "video-clip" &&
      scene.source.props["assetId"] === assetId,
  )?.id;
  const clips = options.outputs.map((output) =>
    snapshot.timelines
      .find((timeline) => timeline.outputId === output.id)
      ?.tracks.flatMap((track) => (track.kind === "scene" ? track.clips : []))
      .find((clip) => clip.sceneId === sceneId),
  );
  const [placed] = clips;
  return placed === undefined || clips.includes(undefined)
    ? undefined
    : {
        assetId,
        sceneClipId: placed.id,
        startFrame: options.clip.startFrame,
        outputs: options.outputs,
      };
}
