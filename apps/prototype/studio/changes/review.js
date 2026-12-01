import { onClick } from "../actions.js";
import { recordVersion } from "../edits.js";
import { putClips } from "../model/operations.js";
import { change, notify, studio } from "../store.js";

export const variants = [
  { id: "highlights", name: "Highlights" },
  { id: "compare", name: "Compare" },
  { id: "suggestions", name: "Suggestions" },
];

export function isApplied(item) {
  if (studio.changesVariant === "suggestions") return item.state === "kept";
  return item.state !== "dropped";
}

export function applyChangeState(options) {
  const { change: item, applied } = options;
  const placed = applied ? item.after : item.before;
  putClips({ timeline: studio.timeline, placed, removeIds: [] });
  placed.forEach(({ clip }) => {
    const asset = studio.assets.find((each) => each.id === clip.assetId);
    const shot = studio.shots.find((each) => each.id === asset?.shotId);
    if (shot !== undefined && asset?.kind === "clip")
      shot.usedClipId = asset.id;
  });
}

function setState(options) {
  const { changeId, state } = options;
  const item = studio.review?.changes.find((each) => each.id === changeId);
  if (item === undefined) return;
  const wasApplied = isApplied(item);
  item.state = state;
  if (wasApplied !== isApplied(item)) {
    applyChangeState({ change: item, applied: isApplied(item) });
  }
  notify();
}

export function setVariant(variantId) {
  const changes = studio.review?.changes ?? [];
  const applied = changes.map(isApplied);
  studio.changesVariant = variantId;
  changes.forEach((item) => {
    const index = changes.indexOf(item);
    if (applied[index] !== isApplied(item)) {
      applyChangeState({ change: item, applied: isApplied(item) });
    }
  });
  notify();
}

export function focusChange(item) {
  const clipIds = item.after.map((placed) => placed.clip.id);
  const [first] = clipIds;
  change({
    playhead: item.frame,
    selection: {
      clipIds: first === undefined ? [] : [first],
      shotId: undefined,
    },
  });
}

export function changedClipIds() {
  const ids = new Map();
  (studio.review?.changes ?? []).forEach((item) => {
    item.after.forEach((placed) => ids.set(placed.clip.id, item));
  });
  return ids;
}

function finishReview() {
  const review = studio.review;
  if (review === undefined) return;
  const open = review.changes.filter((item) => item.state === "open");
  if (studio.changesVariant === "suggestions" && open.length > 0) {
    open.forEach((item) => setState({ changeId: item.id, state: "kept" }));
  }
  const kept = review.changes.filter(isApplied);
  if (studio.changesVariant === "suggestions" && kept.length > 0) {
    recordVersion({
      by: "lead",
      summary: kept.map((item) => item.summary).join("; "),
    });
  }
  change({ review: undefined });
}

onClick({
  "keep-change": ({ data }) =>
    setState({ changeId: data.change, state: "kept" }),
  "drop-change": ({ data }) =>
    setState({ changeId: data.change, state: "dropped" }),
  "show-change": ({ data }) => {
    const review = studio.review;
    const item = review?.changes.find((each) => each.id === data.change);
    if (review === undefined || item === undefined) return;
    review.index = review.changes.indexOf(item);
    focusChange(item);
  },
  "step-change": ({ data }) => {
    const review = studio.review;
    if (review === undefined) return;
    const count = review.changes.length;
    review.index = (review.index + Number(data.step) + count) % count;
    focusChange(review.changes[review.index]);
  },
  "finish-review": () => finishReview(),
  "pick-variant": ({ data }) => setVariant(data.variant),
});
