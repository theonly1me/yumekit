import { onClick } from "../actions.js";
import { assetArt } from "../art.js";
import { mediaListMarkup } from "../media/media.js";
import { shotRangeText } from "../seed/story.js";
import { chapterTextMarkup, editableMarkup } from "../inlineEdit.js";
import { shotCardMarkup } from "../shots/shotCard.js";
import {
  nextChapterAction,
  previewAsset,
  versionsOf,
} from "../shots/shotFacts.js";
import { shownFilter, versionFiltersMarkup } from "./versionFilters.js";
import { runChapterAction } from "./chapterAction.js";
import { change, studio } from "../store.js";
import { readyVideoMarkup } from "../sheets/export.js";
import { countText, escapeText } from "../text.js";
import {
  chapterById,
  chapterNumber,
  chapterShots,
  chapterStatus,
  waitingCount,
} from "./chapterFacts.js";

function thumbsOf(chapterId) {
  return chapterShots(chapterId)
    .map((shot) => {
      const shown = previewAsset({ shot, assets: studio.assets });
      return `<span class="chapter-thumb">${assetArt(shown)}</span>`;
    })
    .join("");
}

function chapterCardMarkup(chapter) {
  const number = chapterNumber(chapter);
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
        <p class="fact">${countText({ count: studio.story.chapters.length, one: "chapter", many: "chapters" })}, ${countText({ count: studio.shots.length, one: "shot", many: "shots" })}. Open a chapter to pick its pictures and clips.</p>
      </div>
    </div>
    <div class="chapter-cards">${studio.story.chapters.map(chapterCardMarkup).join("")}</div>`;
}

function chapterTab(options) {
  const { tab, name } = options;
  return `<button type="button" class="segment" data-action="chapter-tab" data-tab="${tab}" aria-pressed="${studio.chapterTab === tab}">${name}</button>`;
}

function shotsMarkup(shots) {
  const filter = shownFilter();
  const shown = shots.filter(
    (shot) =>
      filter.id === "all" ||
      versionsOf({ shot, assets: studio.assets }).some((asset) =>
        filter.test({ asset, shot }),
      ),
  );
  const cards =
    shown.length === 0
      ? `<p class="fact">No version matches this filter.</p>`
      : shown.map((shot) => shotCardMarkup({ shot, filter })).join("");
  return `${versionFiltersMarkup(studio.chapterId)}<div class="chapter-shots">${cards}</div>`;
}

function chapterMarkup(chapter) {
  const chapters = studio.story.chapters;
  const index = chapters.indexOf(chapter);
  const shots = chapterShots(chapter.id);
  const next = nextChapterAction({ shots, assets: studio.assets });
  const step = (offset) => chapters[index + offset];
  const stepButton = (options) => {
    const target = step(options.offset);
    return target === undefined
      ? ""
      : `<button type="button" data-action="open-chapter" data-chapter="${target.id}">${options.text}</button>`;
  };
  const body =
    studio.chapterTab === "media"
      ? mediaListMarkup({ compact: false, chapterId: chapter.id })
      : shotsMarkup(shots);
  return `<div class="chapter-page">
    <nav class="chapter-nav" aria-label="Chapters">
      <button type="button" data-action="close-chapter">Board</button>
      <span class="fact">Chapter ${index + 1} of ${chapters.length}</span>
      <span class="tool-spacer"></span>
      ${stepButton({ offset: -1, text: "Previous chapter" })}
      ${stepButton({ offset: 1, text: "Next chapter" })}
    </nav>
    <div class="board-head">
      <div>
        ${editableMarkup({ tag: "h2", field: "chapter-name", owner: chapter.id, text: chapter.name, label: "Chapter name" })}
        <p class="fact">${shotRangeText(chapter)}. ${chapterStatus(chapter.id)}.</p>
      </div>
    </div>
    <div class="chapter-story">${chapterTextMarkup(chapter)}</div>
    <div class="segments chapter-tabs" role="group" aria-label="Chapter parts">
      ${chapterTab({ tab: "shots", name: "Shots" })}
      ${chapterTab({ tab: "media", name: "Media" })}
    </div>
    ${body}
    <footer class="chapter-foot">
      <p class="fact">Mark only what needs a change. Everything else counts as approved.</p>
      <button type="button" class="primary" data-action="chapter-next" ${studio.activity === undefined ? "" : "disabled"}>${escapeText(next.text)}</button>
    </footer>
  </div>`;
}

export function renderBoard(element) {
  const chapter = chapterById(studio.chapterId);
  const ready = readyVideoMarkup({ withCut: true });
  element.innerHTML = `${ready}${chapter === undefined ? overviewMarkup() : chapterMarkup(chapter)}`;
}

onClick({
  "open-chapter": ({ data }) =>
    change({ chapterId: data.chapter, chapterTab: "shots" }),
  "close-chapter": () => change({ chapterId: undefined }),
  "chapter-tab": ({ data }) => change({ chapterTab: data.tab }),
  "chapter-next": () =>
    runChapterAction(
      nextChapterAction({
        shots: chapterShots(studio.chapterId),
        assets: studio.assets,
      }),
    ),
});
