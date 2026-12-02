import { studio } from "../store.js";
import { escapeText } from "../text.js";
import { isApplied, variants } from "./review.js";

const intros = {
  highlights:
    "Changed clips glow on the timeline. Undo any change you do not want.",
  compare: "Before and After show the same moment, at the changed clip.",
  suggestions:
    "Keep or reject each change. A rejected change goes back to how it was.",
};

function pickerMarkup() {
  const buttons = variants
    .map(
      (variant) =>
        `<button type="button" data-action="pick-variant" data-variant="${variant.id}" aria-pressed="${studio.changesVariant === variant.id}">${variant.name}</button>`,
    )
    .join("");
  return `<div class="change-view-picker" role="group" aria-label="Show the lead's changes as"><span class="fact">Show the lead's changes as</span>${buttons}</div>`;
}

function actionsOf(item) {
  const show = `<button type="button" data-action="show-change" data-change="${item.id}">Show</button>`;
  if (studio.changesVariant === "suggestions") {
    if (item.state !== "open") {
      return `${show}<span class="change-state">${item.state === "kept" ? "Kept" : "Rejected"}</span>`;
    }
    return `${show}<button type="button" data-action="drop-change" data-change="${item.id}" aria-label="Reject this change">✕</button><button type="button" data-action="keep-change" data-change="${item.id}" aria-label="Keep this change">✓</button>`;
  }
  return isApplied(item)
    ? `${show}<button type="button" data-action="drop-change" data-change="${item.id}">Undo this</button>`
    : `${show}<span class="change-state">Undone</span><button type="button" data-action="keep-change" data-change="${item.id}">Put back</button>`;
}

function itemMarkup(options) {
  const { item, index, current } = options;
  const note = studio.notes.find((each) => each.id === item.noteId);
  return `<li class="change-item" data-current="${current}" data-state="${item.state}" data-applied="${isApplied(item)}">
    <span class="change-number">${index + 1}</span>
    <span class="change-text">${escapeText(item.summary)}<em>Your note ${note?.number ?? ""}: ${escapeText(note?.text ?? "")}</em></span>
    <span class="change-actions">${actionsOf(item)}</span>
  </li>`;
}

export function reviewStripMarkup() {
  const review = studio.review;
  if (review === undefined) return "";
  const variant = studio.changesVariant;
  const items = review.changes
    .map((item) => ({ item, index: review.changes.indexOf(item) }))
    .filter(({ index }) => variant !== "compare" || index === review.index)
    .map(({ item, index }) =>
      itemMarkup({ item, index, current: index === review.index }),
    )
    .join("");
  const stepper =
    variant === "compare"
      ? `<button type="button" data-action="step-change" data-step="-1" aria-label="Previous change">‹</button><span class="fact">${review.index + 1} of ${review.changes.length}</span><button type="button" data-action="step-change" data-step="1" aria-label="Next change">›</button>`
      : "";
  const finish = variant === "suggestions" ? "Keep the rest" : "Done";
  return `<section class="review-strip" data-variant="${variant}" aria-label="Changes from the lead">
    <header>
      <p><strong>The lead made ${review.changes.length === 1 ? "1 change" : `${review.changes.length} changes`}.</strong> ${intros[variant]}</p>
      ${pickerMarkup()}
      ${stepper}
      <button type="button" class="primary" data-action="finish-review">${finish}</button>
    </header>
    <ol>${items}</ol>
  </section>`;
}
