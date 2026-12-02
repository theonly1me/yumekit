import { assetArt, assetTitle } from "../art.js";
import { studio } from "../store.js";
import { escapeText } from "../text.js";

const kindWords = {
  picture: "Picture",
  clip: "Clip",
  voice: "Voice",
  music: "Music",
  sound: "Sound",
};

function kindWordOf(asset) {
  if (asset.kind === "clip" && asset.stage === "draft") return "Draft clip";
  return kindWords[asset.kind] ?? "";
}

export function tileMarkup(options) {
  const { asset, used, compact } = options;
  const inCut = used.has(asset.id);
  const facts = [
    kindWordOf(asset),
    asset.round === undefined ? "" : `Round ${asset.round}`,
    asset.quality ?? `${asset.seconds} s`,
    asset.cost === undefined ? "" : `$${asset.cost.toFixed(2)}`,
  ]
    .filter(Boolean)
    .join(", ");
  const badges = `${inCut ? `<span class="tag">In the cut</span>` : ""}${asset.kept ? `<span class="tag">Kept</span>` : ""}`;
  const actions = asset.discarded
    ? `<button type="button" data-action="restore-asset" data-asset="${asset.id}">Restore</button>`
    : `<button type="button" data-action="keep-asset" data-asset="${asset.id}" aria-pressed="${asset.kept}">Keep</button>
       <button type="button" data-action="discard-asset" data-asset="${asset.id}" ${inCut ? `disabled title="It is in the cut. Remove it from the cut first."` : ""}>Discard</button>
       <button type="button" data-action="add-asset" data-asset="${asset.id}">Add to the cut</button>`;
  return `<li class="tile" draggable="${!asset.discarded}" data-drag-asset="${asset.id}" data-discarded="${asset.discarded}" data-compact="${compact}">
    <div class="tile-art">${assetArt(asset)}</div>
    <div class="tile-text"><strong>${escapeText(assetTitle({ asset, shots: studio.shots }))}</strong><span>${facts}</span>${badges}</div>
    ${compact ? "" : `<div class="tile-actions">${actions}</div>`}
  </li>`;
}
