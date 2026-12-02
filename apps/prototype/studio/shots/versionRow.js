import { assetArt, versionCode } from "../art.js";
import { editableMarkup } from "../inlineEdit.js";
import { assetLabel } from "../seed/shots.js";
import { studio } from "../store.js";
import { escapeText } from "../text.js";
import { commentMarkup, marksMarkup, pinsMarkup, tagsMarkup } from "./marks.js";

const nameOf = (assetId) => studio.assets.find((asset) => asset.id === assetId);

function badgesMarkup(options) {
  const { asset, inUse } = options;
  const replaced = nameOf(asset.replacedBy);
  const original = nameOf(asset.replaces);
  return [
    `<span class="badge">${assetLabel(asset)}</span>`,
    inUse ? `<span class="badge in-use">In use</span>` : "",
    original === undefined
      ? ""
      : `<span class="badge new">Remade from ${versionCode(original)}</span>`,
    replaced === undefined
      ? ""
      : `<span class="badge">Replaced by ${versionCode(replaced)}</span>`,
  ].join("");
}

function verdictsMarkup(options) {
  const { asset, inUse, locked } = options;
  const off = locked ? "disabled" : "";
  return `<div class="verdicts" role="group" aria-label="Your answer for ${escapeText(asset.name)}">
    <button type="button" data-action="use-version" data-asset="${asset.id}" aria-pressed="${inUse}" ${off}>${inUse ? "In use" : "Use this one"}</button>
    <button type="button" data-action="mark-mistakes" data-asset="${asset.id}" aria-pressed="${asset.verdict === "mistakes"}" ${off}>Has mistakes</button>
    <button type="button" data-action="discard-asset" data-asset="${asset.id}" ${inUse || locked ? "disabled" : ""}>Don't use this one</button>
  </div>`;
}

function mediaMarkup(options) {
  const { asset, locked } = options;
  if (locked) {
    return `<div class="version-picture" data-locked="true">${assetArt(asset)}</div>
      <p class="fact">The shot is locked. Unlock it to mark this.</p>`;
  }
  return `<div class="version-picture" data-pin-version="${asset.id}" role="img" aria-label="${escapeText(asset.name)}. Click to pin a mistake.">${assetArt(asset)}${pinsMarkup(asset)}</div>
      <p class="fact">Click the picture to pin a mistake.</p>`;
}

export function versionRowMarkup(options) {
  const { shot, asset } = options;
  const inUse = asset.id === shot.usedClipId || asset.id === shot.usedPictureId;
  const locked = shot.locked;
  return `<article class="shot-version" data-verdict="${asset.verdict ?? "none"}" data-in-use="${inUse}" data-replaced="${asset.replacedBy !== undefined}">
    <div class="row-media">
      ${mediaMarkup({ asset, locked })}
    </div>
    <div class="review-panel">
      ${editableMarkup({ tag: "h4", field: "version-name", owner: asset.id, text: asset.name, label: "Version name", className: "version-name" })}
      <p class="review-badges">${badgesMarkup({ asset, inUse })}</p>
      ${verdictsMarkup({ asset, inUse, locked })}
      ${locked ? "" : `${tagsMarkup(asset)}${marksMarkup(asset)}${commentMarkup(asset)}`}
    </div>
  </article>`;
}
