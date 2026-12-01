import { stageOf } from "../shots/shotFacts.js";
import { studio } from "../store.js";
import { countText } from "../text.js";

export function chapterById(chapterId) {
  return studio.story.chapters.find((chapter) => chapter.id === chapterId);
}

export function chapterNumber(chapter) {
  return studio.story.chapters.indexOf(chapter) + 1;
}

export function chapterOfShot(shot) {
  return studio.story.chapters.find(
    ({ shots: [first, last] }) => shot.number >= first && shot.number <= last,
  );
}

export function shotsOfChapter(options) {
  const { chapterId, shots } = options;
  return shots.filter((shot) => chapterOfShot(shot)?.id === chapterId);
}

export function chapterShots(chapterId) {
  return shotsOfChapter({ chapterId, shots: studio.shots });
}

function stagesOf(chapterId) {
  return chapterShots(chapterId).map((shot) =>
    stageOf({ shot, assets: studio.assets }),
  );
}

export function waitingCount(chapterId) {
  return stagesOf(chapterId).filter((stage) =>
    ["pick-picture", "pick-draft", "final"].includes(stage),
  ).length;
}

export function chapterStatus(chapterId) {
  const stages = stagesOf(chapterId);
  const count = (stage) => stages.filter((each) => each === stage).length;
  if (count("making") > 0) return "The lead is making pictures and clips";
  const waiting = waitingCount(chapterId);
  if (waiting > 0)
    return `${countText({ count: waiting, one: "shot waits", many: "shots wait" })} for your pick`;
  if (count("locked") === stages.length) return "Every shot is approved";
  if (count("empty") === stages.length) return "No pictures yet";
  return "Ready for the next step";
}
