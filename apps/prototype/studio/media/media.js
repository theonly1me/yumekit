import { onClick } from "../actions.js";
import { assetArt, assetTitle } from "../art.js";
import { editTimeline } from "../edits.js";
import { usedAssetIds } from "../model/facts.js";
import { placeAsset } from "../model/operations.js";
import { change, nextId, notify, showToast, studio } from "../store.js";
import { countText, escapeText } from "../text.js";
import { shotsOfChapter } from "../chapters/chapterFacts.js";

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

function groupsOf(options) {
  const { assets, shots } = options;
  const shotGroups = shots.map((shot) => ({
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

function inChapter(options) {
  const { chapterId, shots } = options;
  if (chapterId === undefined) return () => true;
  const shotIds = new Set(shots.map((shot) => shot.id));
  return (asset) => asset.shotId === undefined || shotIds.has(asset.shotId);
}

export function mediaListMarkup(options) {
  const { compact, chapterId } = options;
  const used = usedAssetIds(studio.timeline);
  const shots =
    chapterId === undefined
      ? studio.shots
      : shotsOfChapter({ chapterId, shots: studio.shots });
  const assets = studio.assets.filter(inChapter({ chapterId, shots }));
  const filter =
    filters.find((each) => each.id === studio.mediaFilter) ?? filters[0];
  const shown = assets.filter((asset) => filter.test({ asset, used }));
  const discarded = assets.filter((asset) => asset.discarded).length;
  const chips = filters
    .map(
      (each) =>
        `<button type="button" class="chip" data-action="media-filter" data-filter="${each.id}" aria-pressed="${each.id === filter.id}">${each.name} <span>${assets.filter((asset) => each.test({ asset, used })).length}</span></button>`,
    )
    .join("");
  const groups = groupsOf({ assets: shown, shots })
    .map(
      (group) =>
        `<section class="media-group"><h3>${escapeText(group.name)}</h3><ul class="tiles">${group.assets.map((asset) => tileMarkup({ asset, used, compact })).join("")}</ul></section>`,
    )
    .join("");
  const empty = compact
    ? ""
    : `<button type="button" data-action="empty-discarded" data-chapter="${chapterId ?? ""}" ${discarded === 0 ? "disabled" : ""}>Empty discarded (${discarded})</button>`;
  return `<div class="media-bar"><div class="chips">${chips}</div>${empty}</div>${groups === "" ? `<p class="fact">Nothing here.</p>` : groups}`;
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
  "empty-discarded": ({ data }) => {
    const chapterId = data.chapter === "" ? undefined : data.chapter;
    const shots =
      chapterId === undefined
        ? studio.shots
        : shotsOfChapter({ chapterId, shots: studio.shots });
    const isScoped = inChapter({ chapterId, shots });
    const doomed = studio.assets.filter(
      (asset) => asset.discarded && isScoped(asset),
    );
    const files = countText({
      count: doomed.length,
      one: "file",
      many: "files",
    });
    change({
      confirm: {
        kind: "danger",
        title: `Delete ${files} from this computer?`,
        body: "You cannot undo this. Kept and used files are not touched.",
        yes: "Delete the files",
        onYes: () => {
          studio.assets = studio.assets.filter(
            (asset) => !doomed.includes(asset),
          );
          showToast(`Deleted ${files}.`);
        },
      },
    });
  },
});
