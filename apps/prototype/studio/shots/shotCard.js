import { openAttribute } from "../disclosure.js";
import { editableMarkup } from "../inlineEdit.js";
import { priceOf } from "../seed/shots.js";
import { studio } from "../store.js";
import { countText, dollarsText, escapeText } from "../text.js";
import { stageOf, stageTexts, versionsOf } from "./shotFacts.js";
import { versionRowMarkup } from "./versionRow.js";

const workPrices = {
  pictures: 3 * priceOf("picture"),
  drafts: 2 * priceOf("draft"),
};

function workButton(options) {
  const { shot, kind, text } = options;
  return `<button type="button" data-action="make-shot-work" data-kind="${kind}" data-shot="${shot.id}">${text}, ${dollarsText(workPrices[kind])}</button>`;
}

function plainButton(options) {
  const { action, shot, text } = options;
  return `<button type="button" data-action="${action}" data-shot="${shot.id}">${text}</button>`;
}

function actionsOf(options) {
  const { shot, stage } = options;
  const morePictures = workButton({
    shot,
    kind: "pictures",
    text: "More pictures",
  });
  const moreDrafts = workButton({ shot, kind: "drafts", text: "More drafts" });
  const byStage = {
    making: [plainButton({ action: "stop-lead", shot, text: "Stop" })],
    empty: [workButton({ shot, kind: "pictures", text: "Make pictures" })],
    "pick-picture": [morePictures],
    "needs-drafts": [morePictures],
    "pick-draft": [moreDrafts],
    "needs-final": [moreDrafts],
    final: [
      plainButton({ action: "lock-shot", shot, text: "Approve and lock" }),
    ],
    locked: [plainButton({ action: "unlock-shot", shot, text: "Unlock" })],
  };
  return byStage[stage].join("");
}

function presetsMarkup(shot) {
  const chips = Object.entries(shot.presets)
    .map(
      ([preset, value]) =>
        `<button type="button" class="preset" data-action="cycle-preset" data-shot="${shot.id}" data-preset="${preset}" title="Change the ${preset}">${escapeText(value)}</button>`,
    )
    .join("");
  return `<details class="presets" data-disclosure="presets-${shot.id}" ${openAttribute({ key: `presets-${shot.id}`, openFirst: false })}><summary>Camera: ${escapeText(Object.values(shot.presets).join(", "))}</summary><div class="chips">${chips}</div></details>`;
}

const groups = [
  { name: "Finals", test: (asset) => asset.stage === "final" },
  { name: "Draft clips", test: (asset) => asset.stage === "draft" },
  { name: "Pictures", test: (asset) => asset.kind === "picture" },
];

function versionGroupsMarkup(options) {
  const { shot, filter } = options;
  const versions = versionsOf({ shot, assets: studio.assets }).filter((asset) =>
    filter.test({ asset, shot }),
  );
  const isFiltered = filter.id !== "all";
  const filled = groups
    .map((group) => ({ ...group, versions: versions.filter(group.test) }))
    .filter((group) => group.versions.length > 0);
  if (filled.length === 0) {
    return `<div class="version-empty">${shot.making === undefined ? "No pictures yet" : `<span class="making-line wide" aria-hidden="true"></span>The lead is making them`}</div>`;
  }
  return [...filled.entries()]
    .map(([index, group]) => {
      const rows = group.versions
        .map((asset) => versionRowMarkup({ shot, asset }))
        .join("");
      const summary = `${group.name}, ${countText({ count: group.versions.length, one: "version", many: "versions" })}`;
      const key = `${shot.id}-${group.name}`;
      return `<details class="version-group" data-disclosure="${key}" ${isFiltered ? "open" : openAttribute({ key, openFirst: index === 0 })}><summary>${summary}</summary>${rows}</details>`;
    })
    .join("");
}

export function shotCardMarkup(options) {
  const { shot } = options;
  const stage = stageOf({ shot, assets: studio.assets });
  return `<section class="shot-section" data-stage="${stage}" data-shot="${shot.id}">
    <header class="shot-head">
      <span class="shot-number">${shot.number}</span>
      ${editableMarkup({ tag: "h3", field: "shot-title", owner: shot.id, text: shot.title, label: "Shot name" })}
      ${shot.locked ? `<span class="lock-tag">Locked</span>` : ""}
      <span class="tool-spacer"></span>
      <div class="shot-actions">${actionsOf({ shot, stage })}</div>
    </header>
    <p class="stage-line">${stageTexts[stage]}. “${escapeText(shot.line)}”</p>
    ${presetsMarkup(shot)}
    ${versionGroupsMarkup(options)}
  </section>`;
}
