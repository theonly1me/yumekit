import { onClick } from "../actions.js";
import { assetArt, assetTitle } from "../art.js";
import { editTimeline } from "../edits.js";
import { usedAssetIds } from "../model/facts.js";
import { placeAsset } from "../model/operations.js";
import { change, nextId, notify, showToast, studio } from "../store.js";
import { escapeText } from "../text.js";

const filters = [
  { id: "all", name: "All", test: ({ asset }) => !asset.discarded },
  {
    id: "cut",
    name: "In the cut",
    test: ({ asset, used }) => used.has(asset.id),
  },
  {
    id: "unused",
    name: "Not used",
    test: ({ asset, used }) => !asset.discarded && !used.has(asset.id),
  },
  {
    id: "kept",
    name: "Kept",
    test: ({ asset }) => asset.kept && !asset.discarded,
  },
  { id: "discarded", name: "Discarded", test: ({ asset }) => asset.discarded },
];

function groupsOf(assets) {
  const shotGroups = studio.shots.map((shot) => ({
    name: `Shot ${shot.number}, ${shot.title}`,
    assets: assets.filter(
      (asset) => asset.shotId === shot.id && asset.kind !== "voice",
    ),
  }));
  const sound = ["voice", "music", "sound"].map((kind) => ({
    name:
      kind === "voice" ? "Voice lines" : kind === "music" ? "Music" : "Sounds",
    assets: assets.filter((asset) => asset.kind === kind),
  }));
  return [...shotGroups, ...sound].filter((group) => group.assets.length > 0);
}

function tileMarkup(options) {
  const { asset, used, compact } = options;
  const inCut = used.has(asset.id);
  const facts = [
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

export function mediaListMarkup(options) {
  const { compact } = options;
  const used = usedAssetIds(studio.timeline);
  const filter =
    filters.find((each) => each.id === studio.mediaFilter) ?? filters[0];
  const shown = studio.assets.filter((asset) => filter.test({ asset, used }));
  const chips = filters
    .map(
      (each) =>
        `<button type="button" class="chip" data-action="media-filter" data-filter="${each.id}" aria-pressed="${each.id === filter.id}">${each.name} <span>${studio.assets.filter((asset) => each.test({ asset, used })).length}</span></button>`,
    )
    .join("");
  const groups = groupsOf(shown)
    .map(
      (group) =>
        `<section class="media-group"><h3>${escapeText(group.name)}</h3><ul class="tiles">${group.assets.map((asset) => tileMarkup({ asset, used, compact })).join("")}</ul></section>`,
    )
    .join("");
  return `<div class="chips">${chips}</div>${groups === "" ? `<p class="fact">Nothing here.</p>` : groups}`;
}

export function renderMedia(element) {
  const discarded = studio.assets.filter((asset) => asset.discarded).length;
  element.innerHTML = `<div class="media-head">
      <div><h2>Media</h2><p class="fact">Every picture, clip, voice line, and piece of music from every round. Discard hides a file and keeps it until you empty the discarded files. Drag a file onto a track in the cut.</p></div>
      <button type="button" data-action="empty-discarded" ${discarded === 0 ? "disabled" : ""}>Empty discarded (${discarded})</button>
    </div>
    ${mediaListMarkup({ compact: false })}`;
}

function assetOf(assetId) {
  return studio.assets.find((asset) => asset.id === assetId);
}

function trackFor(asset) {
  return asset.kind === "clip" || asset.kind === "picture"
    ? "video"
    : asset.kind;
}

export function bindMediaDrag(root) {
  root.addEventListener("dragstart", (event) => {
    if (!(event.target instanceof HTMLElement)) return;
    const assetId = event.target
      .closest("[data-drag-asset]")
      ?.getAttribute("data-drag-asset");
    if (assetId) event.dataTransfer?.setData("text/plain", assetId);
  });
}

onClick({
  "media-filter": ({ data }) => change({ mediaFilter: data.filter }),
  "keep-asset": ({ data }) => {
    const asset = assetOf(data.asset);
    if (asset === undefined) return;
    asset.kept = !asset.kept;
    notify();
  },
  "discard-asset": ({ data }) => {
    const asset = assetOf(data.asset);
    if (asset === undefined) return;
    asset.discarded = true;
    asset.kept = false;
    showToast("Discarded. Find it under Discarded to restore it.");
  },
  "restore-asset": ({ data }) => {
    const asset = assetOf(data.asset);
    if (asset === undefined) return;
    asset.discarded = false;
    showToast("Restored.");
  },
  "add-asset": ({ data }) => {
    const asset = assetOf(data.asset);
    if (asset === undefined) return;
    const added = editTimeline({
      label: `Added ${assetTitle({ asset, shots: studio.shots })}`,
      apply: (timeline) =>
        placeAsset({
          timeline,
          trackId: trackFor(asset),
          asset,
          start: Math.round(studio.playhead),
          idOf: nextId,
        }) !== undefined,
    });
    if (added) showToast("Added at the playhead, or in the next gap after it.");
  },
  "empty-discarded": () => {
    const count = studio.assets.filter((asset) => asset.discarded).length;
    change({
      confirm: {
        kind: "danger",
        title: `Delete ${count === 1 ? "1 file" : `${count} files`} from this computer?`,
        body: "You cannot undo this. Kept and used files are not touched.",
        yes: "Delete the files",
        onYes: () => {
          studio.assets = studio.assets.filter((asset) => !asset.discarded);
          showToast(`Deleted ${count === 1 ? "1 file" : `${count} files`}.`);
        },
      },
    });
  },
});
