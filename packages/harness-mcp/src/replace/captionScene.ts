import { isDeepStrictEqual } from "node:util";
import {
  captionComponent,
  type Asset,
  type JsonObject,
  type ProjectSnapshot,
  type Scene,
  type Timeline,
} from "@yumekit/project";
import { isTestServerAsset } from "../timeline/narrationChecks.js";
import { uniqueId } from "../timeline/narrationPlan.js";
import { captionTrackOf } from "./soundRoles.js";

type CaptionStyle = JsonObject[string] | undefined;

function isCaptionSceneOf(options: {
  scene: Scene;
  assetId: string;
  style: CaptionStyle;
}): boolean {
  const { source } = options.scene;
  return (
    source.kind === "kit" &&
    source.component === captionComponent &&
    source.props["assetId"] === options.assetId &&
    isDeepStrictEqual(source.props["style"], options.style)
  );
}

export function captionStyleOf(options: {
  snapshot: ProjectSnapshot;
  timeline: Timeline;
}): CaptionStyle {
  const track = captionTrackOf(options);
  const sceneIds =
    track?.kind === "scene" ? track.clips.map((clip) => clip.sceneId) : [];
  for (const sceneId of sceneIds) {
    const scene = options.snapshot.scenes.find((each) => each.id === sceneId);
    if (scene?.source.kind !== "kit") continue;
    if (scene.source.component !== captionComponent) continue;
    return scene.source.props["style"];
  }
  return undefined;
}

export function captionSceneOf(options: {
  scenes: Scene[];
  asset: Asset;
  style: CaptionStyle;
}): { scene: Scene | undefined; sceneId: string | undefined } {
  const { scenes, asset, style } = options;
  if (!asset.hasWords || isTestServerAsset(asset)) {
    return { scene: undefined, sceneId: undefined };
  }
  const existing = scenes.find((scene) =>
    isCaptionSceneOf({ scene, assetId: asset.id, style }),
  );
  if (existing !== undefined) return { scene: undefined, sceneId: existing.id };
  const sceneId = uniqueId({
    base: `captions-${asset.id}`,
    taken: scenes.map((scene) => scene.id),
  });
  return {
    sceneId,
    scene: {
      id: sceneId,
      title: "Captions",
      notes: "Made by replace_narration.",
      source: {
        kind: "kit",
        component: captionComponent,
        props: { assetId: asset.id, ...(style === undefined ? {} : { style }) },
      },
    },
  };
}
