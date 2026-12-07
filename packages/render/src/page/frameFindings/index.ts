import type { StageProject } from "@yumekit/stage";
import { isShown } from "./box.js";
import { isCaptionOnly } from "./captionOnly.js";
import { marksOffTargetOf } from "./marksOffTarget.js";
import { partsCutOffOf } from "./partsCutOff.js";
import { textCoveredOf, type CoveredText } from "./textCovered.js";
import { textOutsideOf } from "./textOutside.js";

export type { CoveredText } from "./textCovered.js";

export interface FrameFindings {
  textOutside: string[];
  textCovered: CoveredText[];
  partsCutOff: string[];
  marksOffTarget: string[];
  captionOnly: boolean;
  firstFrameVideos: string[];
}

const hitAllStyle = "*{pointer-events:auto !important}";

function isInTransition(sceneBox: HTMLElement): boolean {
  const { transform, opacity, clipPath } = sceneBox.style;
  return transform !== "" || opacity !== "" || clipPath !== "";
}

function firstFrameVideosOf(options: {
  stageElement: HTMLElement;
  project: StageProject;
}): string[] {
  const firstPictures = new Map<string, string>(
    Object.entries(options.project.assets).flatMap(([assetId, asset]) =>
      asset.framePictures === undefined
        ? []
        : [[`${asset.framePictures.urlPrefix}0.jpg`, assetId] as const],
    ),
  );
  const found = new Set<string>();
  for (const image of options.stageElement.querySelectorAll("img")) {
    const assetId = firstPictures.get(image.getAttribute("src") ?? "");
    if (assetId !== undefined && isShown(image)) found.add(assetId);
  }
  return [...found];
}

function withEveryElementHit<Result>(read: () => Result): Result {
  const style = document.createElement("style");
  style.textContent = hitAllStyle;
  document.head.append(style);
  try {
    return read();
  } finally {
    style.remove();
  }
}

function uniqueCovered(covered: CoveredText[]): CoveredText[] {
  const seen = new Set<string>();
  return covered.filter((item) => {
    const key = `${item.text}\n${item.by}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function frameFindingsOf(options: {
  stageElement: HTMLElement;
  project: StageProject | undefined;
}): FrameFindings {
  const { stageElement, project } = options;
  const stage = stageElement.getBoundingClientRect();
  const allSceneBoxes = [
    ...stageElement.querySelectorAll<HTMLElement>("[data-scene-id]"),
  ];
  const sceneBoxes = allSceneBoxes.filter(
    (sceneBox) => !isInTransition(sceneBox),
  );
  const isMoving = sceneBoxes.length < allSceneBoxes.length;
  return {
    textOutside: [
      ...new Set(
        sceneBoxes.flatMap((sceneBox) => textOutsideOf({ sceneBox, stage })),
      ),
    ],
    textCovered: withEveryElementHit(() =>
      uniqueCovered(
        sceneBoxes.flatMap((sceneBox) => textCoveredOf({ sceneBox, stage })),
      ),
    ),
    partsCutOff: [
      ...new Set(
        sceneBoxes.flatMap((sceneBox) => partsCutOffOf({ sceneBox, stage })),
      ),
    ],
    marksOffTarget: [...new Set(sceneBoxes.flatMap(marksOffTargetOf))],
    captionOnly: !isMoving && isCaptionOnly({ sceneBoxes, stage }),
    firstFrameVideos:
      project === undefined
        ? []
        : firstFrameVideosOf({ stageElement, project }),
  };
}
