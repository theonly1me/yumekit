import { focusChapter } from "../cut/chapterFocus.js";
import { remakeVersions } from "../lead/remake.js";
import { placeInCut, startShotWork } from "../lead/shotWork.js";
import { clipsOf, picturesOf } from "../shots/shotFacts.js";
import { showToast, studio } from "../store.js";
import { countText } from "../text.js";

function firstUnmarked(versions) {
  return versions.find((asset) => asset.verdict !== "mistakes") ?? versions[0];
}

function useDefaultPicture(shot) {
  const pictures = picturesOf({ shot, assets: studio.assets });
  const used = pictures.find((asset) => asset.id === shot.usedPictureId);
  const picture =
    used?.verdict === "mistakes" || used === undefined
      ? firstUnmarked(pictures)
      : used;
  shot.usedPictureId = picture?.id;
  shot.pictureApproved = true;
  placeInCut(shot);
}

function useDefaultDraft(shot) {
  const drafts = clipsOf({ shot, assets: studio.assets }).filter(
    (asset) => asset.stage === "draft",
  );
  const used = drafts.find((asset) => asset.id === shot.usedClipId);
  shot.usedClipId = (used ?? firstUnmarked(drafts))?.id;
  placeInCut(shot);
}

const runners = {
  remake: (next) => remakeVersions(next.versions),
  pictures: (next) => startShotWork({ kind: "pictures", shots: next.shots }),
  drafts: (next) => {
    next.shots.forEach(useDefaultPicture);
    startShotWork({ kind: "drafts", shots: next.shots });
  },
  finals: (next) => {
    next.shots.forEach(useDefaultDraft);
    startShotWork({ kind: "finals", shots: next.shots });
  },
  lock: (next) => {
    next.shots.forEach((shot) => {
      shot.locked = true;
    });
    showToast(
      `Approved ${countText({ count: next.shots.length, one: "shot", many: "shots" })}. The lead asks you before it changes them.`,
    );
  },
  cut: () => focusChapter(studio.chapterId),
};

export function runChapterAction(next) {
  runners[next.kind](next);
}
