import { assetArt, versionCode } from "../art.js";
import { assetLabel, priceOf } from "../seed/shots.js";
import { studio } from "../store.js";
import { dollarsText, escapeText } from "../text.js";
import { shownAssetId, stageOf, stageTexts, versionsOf } from "./shotFacts.js";

function button(options) {
  const { action, shot, text, primary = false } = options;
  return `<button type="button" class="${primary ? "primary" : ""}" data-action="${action}" data-shot="${shot.id}">${text}</button>`;
}

const workPrices = {
  pictures: 3 * priceOf("picture"),
  drafts: 2 * priceOf("draft"),
  finals: priceOf("final"),
};

function workButton(options) {
  const { shot, kind, text } = options;
  return `<button type="button" data-action="make-shot-work" data-kind="${kind}" data-shot="${shot.id}">${text}, ${dollarsText(workPrices[kind])}</button>`;
}

function actionsOf(options) {
  const { shot, stage } = options;
  const byStage = {
    making: [button({ action: "stop-lead", shot, text: "Stop" })],
    empty: [workButton({ shot, kind: "pictures", text: "Make pictures" })],
    "pick-picture": [
      button({
        action: "approve-picture",
        shot,
        text: "Use this picture",
        primary: true,
      }),
      workButton({ shot, kind: "pictures", text: "More pictures" }),
    ],
    "needs-drafts": [workButton({ shot, kind: "drafts", text: "Draft clips" })],
    "pick-draft": [workButton({ shot, kind: "drafts", text: "More drafts" })],
    "needs-final": [
      workButton({ shot, kind: "finals", text: "Make final" }),
      workButton({ shot, kind: "drafts", text: "More drafts" }),
    ],
    final: [
      button({
        action: "lock-shot",
        shot,
        text: "Approve and lock",
        primary: true,
      }),
    ],
    locked: [button({ action: "unlock-shot", shot, text: "Unlock" })],
  };
  return byStage[stage].join("");
}

function versionStrip(options) {
  const { shot, versions } = options;
  if (versions.length === 0) return "";
  const items = versions
    .map((asset) => {
      const inUse =
        asset.id === shot.usedClipId || asset.id === shot.usedPictureId;
      return `<button type="button" class="version" data-action="use-version" data-asset="${asset.id}" aria-pressed="${inUse}" title="${escapeText(assetLabel(asset))}">${assetArt(asset)}<span>${versionCode(asset)}</span></button>`;
    })
    .join("");
  return `<div class="versions" aria-label="Versions of shot ${shot.number}">${items}</div>`;
}

function presetsMarkup(shot) {
  const chips = Object.entries(shot.presets)
    .map(
      ([preset, value]) =>
        `<button type="button" class="preset" data-action="cycle-preset" data-shot="${shot.id}" data-preset="${preset}" title="Change the ${preset}">${escapeText(value)}</button>`,
    )
    .join("");
  return `<details class="presets"><summary>Camera: ${escapeText(Object.values(shot.presets).join(", "))}</summary><div class="chips">${chips}</div></details>`;
}

export function shotCardMarkup(shot) {
  const assets = studio.assets;
  const stage = stageOf({ shot, assets });
  const versions = versionsOf({ shot, assets });
  const shown = assets.find((asset) => asset.id === shownAssetId(shot));
  const noteCount = studio.notes.filter(
    (note) => note.target.shotId === shot.id && note.state !== "answered",
  ).length;
  const selected = studio.selection.shotId === shot.id;
  return `<article class="shot-card" data-stage="${stage}" data-selected="${selected}">
    <header class="shot-head">
      <span class="shot-number">${shot.number}</span>
      <h3>${escapeText(shot.title)}</h3>
      ${shot.locked ? `<span class="lock-tag">Locked</span>` : ""}
    </header>
    <button type="button" class="shot-picture" data-action="select-shot" data-shot="${shot.id}" aria-label="Select shot ${shot.number}">
      ${assetArt(shown)}
      ${shown === undefined ? "" : `<span class="version-tag">${escapeText(assetLabel(shown))}</span>`}
      ${stage === "making" ? `<span class="making-line" aria-hidden="true"></span>` : ""}
    </button>
    <p class="stage-line">${stageTexts[stage]}${shot.presetsChanged ? ". New presets apply to the next round" : ""}</p>
    ${versionStrip({ shot, versions })}
    ${presetsMarkup(shot)}
    <p class="shot-line">“${escapeText(shot.line)}”</p>
    <footer class="shot-actions">
      ${actionsOf({ shot, stage })}
      ${button({ action: "note-shot", shot, text: noteCount > 0 ? `Notes ${noteCount}` : "Note" })}
    </footer>
  </article>`;
}
