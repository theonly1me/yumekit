import { onClick, onInput } from "../actions.js";
import { markTags } from "../seed/versionNames.js";
import { notify, studio } from "../store.js";
import { escapeText } from "../text.js";

const assetOf = (assetId) =>
  studio.assets.find((asset) => asset.id === assetId);

export function pinsMarkup(asset) {
  return [...asset.marks.entries()]
    .map(
      ([index, mark]) =>
        `<span class="pin" style="left:${mark.x * 100}%;top:${mark.y * 100}%">${index + 1}</span>`,
    )
    .join("");
}

export function tagsMarkup(asset) {
  if (asset.verdict !== "mistakes") return "";
  const chips = markTags
    .map(
      (tag) =>
        `<button type="button" class="chip" data-action="toggle-tag" data-asset="${asset.id}" data-tag="${tag}" aria-pressed="${asset.tags.includes(tag)}">${tag}</button>`,
    )
    .join("");
  return `<div class="chips mark-tags">${chips}</div>`;
}

export function marksMarkup(asset) {
  const rows = [...asset.marks.entries()]
    .map(
      ([index, mark]) => `<li class="mark-line">
        <span class="mark-key">${index + 1}</span>
        <input type="text" id="mark-${asset.id}-${index}" data-input="mark-text" data-asset="${asset.id}" data-mark="${index}" value="${escapeText(mark.text)}" placeholder="What is wrong at this pin?" aria-label="Words for pin ${index + 1}" />
        <button type="button" class="quiet" data-action="remove-mark" data-asset="${asset.id}" data-mark="${index}">Remove</button>
      </li>`,
    )
    .join("");
  return rows === "" ? "" : `<ol class="mark-lines">${rows}</ol>`;
}

export function commentMarkup(asset) {
  return `<input type="text" class="version-comment" id="comment-${asset.id}" data-input="version-comment" data-asset="${asset.id}" value="${escapeText(asset.comment)}" placeholder="What is wrong, or what is good, in your words" aria-label="Your words about ${escapeText(asset.name)}" />`;
}

export function bindVersionPins(root) {
  root.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const picture = event.target.closest("[data-pin-version]");
    const asset = assetOf(picture?.getAttribute("data-pin-version"));
    if (picture === null || asset === undefined) return;
    const rect = picture.getBoundingClientRect();
    const share = (value) => Math.round(value * 100) / 100;
    asset.marks.push({
      x: share((event.clientX - rect.left) / rect.width),
      y: share((event.clientY - rect.top) / rect.height),
      text: "",
    });
    asset.verdict = "mistakes";
    notify();
    document
      .getElementById(`mark-${asset.id}-${asset.marks.length - 1}`)
      ?.focus();
  });
}

onInput({
  "mark-text": ({ target, data }) => {
    const mark = assetOf(data.asset)?.marks[Number(data.mark)];
    if (mark !== undefined && target instanceof HTMLInputElement)
      mark.text = target.value;
  },
  "version-comment": ({ target, data }) => {
    const asset = assetOf(data.asset);
    if (asset !== undefined && target instanceof HTMLInputElement)
      asset.comment = target.value;
  },
});

onClick({
  "remove-mark": ({ data }) => {
    const asset = assetOf(data.asset);
    if (asset === undefined) return;
    asset.marks.splice(Number(data.mark), 1);
    notify();
  },
  "toggle-tag": ({ data }) => {
    const asset = assetOf(data.asset);
    if (asset === undefined) return;
    asset.tags = asset.tags.includes(data.tag)
      ? asset.tags.filter((tag) => tag !== data.tag)
      : [...asset.tags, data.tag];
    notify();
  },
  "mark-mistakes": ({ data }) => {
    const asset = assetOf(data.asset);
    if (asset === undefined) return;
    asset.verdict = asset.verdict === "mistakes" ? undefined : "mistakes";
    if (asset.verdict === undefined) {
      asset.marks = [];
      asset.tags = [];
    }
    notify();
  },
});
