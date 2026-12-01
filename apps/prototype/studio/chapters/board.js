import { onClick } from "../actions.js";
import { assetArt } from "../art.js";
import { startShotWork } from "../lead/shotWork.js";
import { mediaListMarkup } from "../media/media.js";
import { shotRangeText, storyOutline } from "../seed/story.js";
import { shotCardMarkup } from "../shots/shotCard.js";
import { nextBoardAction, shownAssetId } from "../shots/shotFacts.js";
import { change, showToast, studio } from "../store.js";
import { countText, escapeText } from "../text.js";
import { focusChapter } from "../cut/chapterFocus.js";
import {
  chapterById,
  chapterShots,
  chapterStatus,
  waitingCount,
} from "./chapterFacts.js";

function thumbsOf(chapterId) {
  return chapterShots(chapterId)
    .map((shot) => {
      const shown = studio.assets.find(
        (asset) => asset.id === shownAssetId(shot),
      );
      return `<span class="chapter-thumb">${assetArt(shown)}</span>`;
    })
    .join("");
}

function chapterCardMarkup(chapter) {
  const number = storyOutline.indexOf(chapter) + 1;
  return `<button type="button" class="chapter-card" data-action="open-chapter" data-chapter="${chapter.id}" data-waiting="${waitingCount(chapter.id) > 0}">
    <span class="fact">Chapter ${number}. ${shotRangeText(chapter)}</span>
    <strong>${escapeText(chapter.name)}</strong>
    <span class="chapter-strip">${thumbsOf(chapter.id)}</span>
    <span class="chapter-status">${chapterStatus(chapter.id)}</span>
  </button>`;
}

function overviewMarkup() {
  return `<div class="board-head">
      <div>
        <h2>Board</h2>
        <p class="fact">${countText({ count: storyOutline.length, one: "chapter", many: "chapters" })}, ${countText({ count: studio.shots.length, one: "shot", many: "shots" })}. Open a chapter to pick its pictures and clips.</p>
      </div>
    </div>
    <div class="chapter-cards">${storyOutline.map(chapterCardMarkup).join("")}</div>`;
}

function chapterTab(options) {
  const { tab, name } = options;
  return `<button type="button" class="segment" data-action="chapter-tab" data-tab="${tab}" aria-pressed="${studio.chapterTab === tab}">${name}</button>`;
}

function chapterMarkup(chapter) {
  const index = storyOutline.indexOf(chapter);
  const shots = chapterShots(chapter.id);
  const next = nextBoardAction({ shots, assets: studio.assets });
  const step = (offset) => storyOutline[index + offset];
  const stepButton = (options) => {
    const target = step(options.offset);
    return target === undefined
      ? ""
      : `<button type="button" data-action="open-chapter" data-chapter="${target.id}">${options.text}</button>`;
  };
  const paragraphs = chapter.paragraphs
    .map((paragraph) => `<p>${escapeText(paragraph)}</p>`)
    .join("");
  const body =
    studio.chapterTab === "media"
      ? mediaListMarkup({ compact: false, chapterId: chapter.id })
      : `<div class="chapter-shots">${shots.map(shotCardMarkup).join("")}</div>`;
  return `<div class="chapter-page">
    <nav class="chapter-nav" aria-label="Chapters">
      <button type="button" data-action="close-chapter">Board</button>
      <span class="fact">Chapter ${index + 1} of ${storyOutline.length}</span>
      <span class="tool-spacer"></span>
      ${stepButton({ offset: -1, text: "Previous chapter" })}
      ${stepButton({ offset: 1, text: "Next chapter" })}
    </nav>
    <div class="board-head">
      <div>
        <h2>${escapeText(chapter.name)}</h2>
        <p class="fact">${shotRangeText(chapter)}. ${chapterStatus(chapter.id)}.</p>
      </div>
      <button type="button" class="primary" data-action="chapter-next" ${studio.activity === undefined ? "" : "disabled"}>${escapeText(next.text)}</button>
    </div>
    <div class="chapter-story">${paragraphs}</div>
    <div class="segments chapter-tabs" role="group" aria-label="Chapter parts">
      ${chapterTab({ tab: "shots", name: "Shots" })}
      ${chapterTab({ tab: "media", name: "Media" })}
    </div>
    ${body}
  </div>`;
}

export function renderBoard(element) {
  const chapter = chapterById(studio.chapterId);
  element.innerHTML =
    chapter === undefined ? overviewMarkup() : chapterMarkup(chapter);
}

onClick({
  "open-chapter": ({ data }) =>
    change({ chapterId: data.chapter, chapterTab: "shots" }),
  "close-chapter": () => change({ chapterId: undefined }),
  "chapter-tab": ({ data }) => change({ chapterTab: data.tab }),
  "chapter-next": () => {
    const shots = chapterShots(studio.chapterId);
    const next = nextBoardAction({ shots, assets: studio.assets });
    if (next.kind === "cut") {
      focusChapter(studio.chapterId);
      return;
    }
    if (next.kind === "approve") {
      next.shots.forEach((shot) => {
        shot.pictureApproved = true;
      });
      showToast(
        `Using ${countText({ count: next.shots.length, one: "picture", many: "pictures" })}. Draft clips start from them.`,
      );
      return;
    }
    startShotWork({ kind: next.kind, shots: next.shots });
  },
});
