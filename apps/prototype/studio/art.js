import { artMarkup } from "../art.js";
import { assetLabel } from "./seed/shots.js";
import { escapeText } from "./text.js";

export function assetArt(asset) {
  if (asset === undefined) {
    return `<div class="art-empty">No picture yet</div>`;
  }
  if (asset.art === undefined) {
    return `<div class="art-sound" data-kind="${asset.kind}"><span>${escapeText(asset.name)}</span></div>`;
  }
  return artMarkup({
    kind: "scene",
    art: asset.art,
    variant: asset.variant,
    mirror: asset.mirror,
  });
}

export function versionCode(asset) {
  if (asset.kind === "picture") return `P${asset.number}`;
  return asset.stage === "final" ? `F${asset.number}` : `D${asset.number}`;
}

export function assetTitle(options) {
  const { asset, shots } = options;
  const shot = shots.find((each) => each.id === asset.shotId);
  if (shot === undefined || asset.kind === "voice") return assetLabel(asset);
  return `Shot ${shot.number}, ${assetLabel(asset)}`;
}
