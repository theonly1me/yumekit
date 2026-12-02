import type { FilmChapters } from "../chapters/filmChapters.js";
import type { Asset, Scene, SceneClip, Snapshot } from "../engine/snapshot.js";
import { sceneNameById } from "../names/index.js";

const shapeTolerance = 0.02;

export interface VideoFrame {
  scene: Scene;
  asset: Asset;
  isFramed: boolean;
  shapesDiffer: boolean;
}

export function cutClipNameOf(options: {
  snapshot: Snapshot;
  film: FilmChapters;
  clip: SceneClip;
}): string {
  const { snapshot, clip } = options;
  const shotId = options.film.cards.find(
    (card) => card.clip.id === clip.id,
  )?.shotId;
  const shot = snapshot.bible.storyPlan?.shots.find(
    (each) => each.id === shotId,
  );
  return (
    shot?.name ??
    sceneNameById({
      sceneId: clip.sceneId,
      scenes: snapshot.scenes,
      assets: snapshot.assets,
    })
  );
}

function shapeOf(size: { widthPixels: number; heightPixels: number }): number {
  return size.widthPixels / size.heightPixels;
}

export function videoFrameOf(options: {
  snapshot: Snapshot;
  outputId: string;
  clip: SceneClip;
}): VideoFrame | undefined {
  const { snapshot, clip } = options;
  const scene = snapshot.scenes.find((each) => each.id === clip.sceneId);
  if (scene?.source.kind !== "kit") return undefined;
  if (scene.source.component !== "video-clip") return undefined;
  const assetId = scene.source.props["assetId"];
  const asset = snapshot.assets.find((each) => each.id === assetId);
  const output = snapshot.project.outputs.find(
    (each) => each.id === options.outputId,
  );
  const { widthPixels, heightPixels } = asset ?? {};
  if (
    asset === undefined ||
    output === undefined ||
    widthPixels === undefined ||
    heightPixels === undefined
  ) {
    return undefined;
  }
  const ratio = shapeOf({ widthPixels, heightPixels }) / shapeOf(output);
  return {
    scene,
    asset,
    isFramed:
      clip.crop !== undefined || scene.source.props["focus"] !== undefined,
    shapesDiffer: Math.abs(ratio - 1) > shapeTolerance,
  };
}

export function needsReframeOf(options: {
  snapshot: Snapshot;
  outputId: string;
  clip: SceneClip;
}): boolean {
  const frame = videoFrameOf(options);
  return frame !== undefined && frame.shapesDiffer && !frame.isFramed;
}
