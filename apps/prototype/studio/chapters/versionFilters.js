import { onClick } from "../actions.js";
import { versionsOf } from "../shots/shotFacts.js";
import { change, studio } from "../store.js";
import { chapterShots } from "./chapterFacts.js";

function isInUse(options) {
  const { asset, shot } = options;
  return asset.id === shot.usedClipId || asset.id === shot.usedPictureId;
}

function isReviewed(options) {
  const { asset } = options;
  return (
    isInUse(options) ||
    asset.verdict === "mistakes" ||
    asset.comment.trim() !== ""
  );
}

const filters = [
  { id: "all", name: "All", test: () => true },
  {
    id: "unreviewed",
    name: "Not reviewed",
    test: (options) => !isReviewed(options),
  },
  {
    id: "mistakes",
    name: "Has mistakes",
    test: ({ asset }) => asset.verdict === "mistakes",
  },
  { id: "in-use", name: "In use", test: isInUse },
  {
    id: "new",
    name: "New",
    test: ({ asset }) => studio.newIds.includes(asset.id),
  },
];

export function shownFilter() {
  return (
    filters.find((filter) => filter.id === studio.versionFilter) ?? filters[0]
  );
}

function versionsInChapter(chapterId) {
  return chapterShots(chapterId).flatMap((shot) =>
    versionsOf({ shot, assets: studio.assets }).map((asset) => ({
      asset,
      shot,
    })),
  );
}

export function versionFiltersMarkup(chapterId) {
  const versions = versionsInChapter(chapterId);
  if (versions.length === 0) return "";
  const shown = shownFilter();
  const reviewed = versions.filter(isReviewed).length;
  const chips = filters
    .map(
      (filter) =>
        `<button type="button" class="chip" data-action="version-filter" data-filter="${filter.id}" aria-pressed="${filter.id === shown.id}">${filter.name} <span>${versions.filter(filter.test).length}</span></button>`,
    )
    .join("");
  return `<div class="version-filters">
    <p><strong>${reviewed}</strong> of ${versions.length} reviewed</p>
    <div class="chips" role="group" aria-label="Show versions">${chips}</div>
  </div>`;
}

onClick({
  "version-filter": ({ data }) => change({ versionFilter: data.filter }),
});
