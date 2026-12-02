import { onClick } from "../actions.js";
import { putClips } from "../model/operations.js";
import { change, notify, studio } from "../store.js";

export const variants = [
  { id: "highlights", name: "Highlights" },
  { id: "compare", name: "Compare" },
  { id: "suggestions", name: "Suggestions" },
];

export function isApplied(item) {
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
  studio.changesVariant = variantId;
  const review = studio.review;
  const current = review?.changes[review.index];
  if (variantId === "compare" && current !== undefined) focusChange(current);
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
  if (studio.review === undefined) return;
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
