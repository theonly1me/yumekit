import { assetLabelOf } from "@yumekit/project/asset-labels";
import type { Asset, Scene } from "../engine/snapshot.js";

export interface NamedShot {
  id: string;
  name?: string | undefined;
}

const sceneWithNoTitle = "Untitled scene";

export function assetNameOf(asset: Asset): string {
  return assetLabelOf(asset);
}

function namedAssetOf(options: { scene: Scene; assets: readonly Asset[] }) {
  const assetId = options.scene.source.props["assetId"];
  return options.assets.find((asset) => asset.id === assetId);
}

function isMadeTitle(options: { title: string; asset: Asset }): boolean {
  const { asset } = options;
  return [
    `Video ${asset.id}`,
    `Captions of ${asset.id}`,
    assetNameOf(asset),
  ].some((madeTitle) => madeTitle === options.title);
}

function shotNameOfAsset(options: {
  asset: Asset;
  shots: readonly NamedShot[] | undefined;
}): string | undefined {
  const { asset } = options;
  if (asset.source.kind !== "tool") return undefined;
  const shotId = asset.source.input["shot_id"];
  return options.shots?.find((shot) => shot.id === shotId)?.name;
}

export function sceneNameOf(options: {
  scene: Scene;
  assets: readonly Asset[];
  shots?: readonly NamedShot[] | undefined;
}): string {
  const { scene } = options;
  const asset = namedAssetOf(options);
  if (
    asset !== undefined &&
    isMadeTitle({ title: scene.title, asset })
  ) {
    if (scene.title.startsWith("Captions")) return "Captions";
    return (
      shotNameOfAsset({ asset, shots: options.shots }) ?? assetNameOf(asset)
    );
  }
  return scene.title.trim() === "" ? sceneWithNoTitle : scene.title;
}

export function sceneNameById(options: {
  sceneId: string;
  scenes: readonly Scene[];
  assets: readonly Asset[];
  shots?: readonly NamedShot[] | undefined;
}): string {
  const scene = options.scenes.find((each) => each.id === options.sceneId);
  return scene === undefined
    ? sceneWithNoTitle
    : sceneNameOf({ scene, assets: options.assets, shots: options.shots });
}
