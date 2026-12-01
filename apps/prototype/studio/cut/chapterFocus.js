import { onClick } from "../actions.js";
import { endOf, shotOfClip, trackOf } from "../model/facts.js";
import { chapterNumber, chapterOfShot } from "../chapters/chapterFacts.js";
import { change, framesPerSecond, studio } from "../store.js";
import { escapeText } from "../text.js";
import { clampZoom } from "./zoom.js";

export function chapterRange(chapterId) {
  const { timeline, assets, shots } = studio;
  const clips = trackOf({ timeline, trackId: "video" }).clips.filter((clip) => {
    const shot = shotOfClip({ clip, assets, shots });
    return shot !== undefined && chapterOfShot(shot)?.id === chapterId;
  });
  if (clips.length === 0) return undefined;
  return {
    start: Math.min(...clips.map((clip) => clip.start)),
    end: Math.max(...clips.map(endOf)),
  };
}

function isFocused(chapterId) {
  const range = chapterRange(chapterId);
  return (
    range !== undefined &&
    studio.range?.start === range.start &&
    studio.range?.end === range.end
  );
}

export function focusChapter(chapterId) {
  const range = chapterRange(chapterId);
  if (range === undefined) {
    change({ view: "cut", range: undefined });
    return;
  }
  const width =
    document.querySelector("[data-lanes-scroll]")?.clientWidth ?? 900;
  const seconds = (range.end - range.start) / framesPerSecond;
  change({
    view: "cut",
    range,
    playhead: range.start,
    playing: false,
    pixelsPerSecond: clampZoom((width * 0.85) / seconds),
    scrollToFrame: range.start,
  });
}

export function chapterBarMarkup() {
  const chips = studio.story.chapters
    .map((chapter) => {
      const hasClips = chapterRange(chapter.id) !== undefined;
      return `<button type="button" class="segment" data-action="focus-chapter" data-chapter="${chapter.id}" aria-pressed="${isFocused(chapter.id)}" ${hasClips ? "" : `disabled title="No clips in the cut yet"`}>${chapterNumber(chapter)} ${escapeText(chapter.name)}</button>`;
    })
    .join("");
  return `<div class="segments chapter-bar" role="group" aria-label="Chapter">
    <button type="button" class="segment" data-action="focus-chapter" data-chapter="" aria-pressed="${studio.range === undefined}">Whole film</button>
    ${chips}
  </div>`;
}

onClick({
  "focus-chapter": ({ data }) => {
    if (data.chapter !== "") {
      focusChapter(data.chapter);
      return;
    }
    change({ range: undefined, pixelsPerSecond: 22, scrollToFrame: 0 });
  },
});
