import {
  areaOf,
  coversStage,
  isShown,
  overlapOf,
  visiblePartOf,
  type Box,
} from "./box.js";
import { isCaption, isPicture, paints } from "./paints.js";

const smallestContentShare = 0.02;

function isContent(options: {
  element: Element;
  sceneBox: HTMLElement;
  stage: Box;
}): boolean {
  const { element, sceneBox, stage } = options;
  if (isCaption(element) || !isShown(element) || !paints(element)) return false;
  const rect = element.getBoundingClientRect();
  if (coversStage({ clip: rect, stage }) && !isPicture(element)) return false;
  const visible = visiblePartOf({ rect, element, sceneBox, stage });
  if (visible === undefined) return false;
  const inside = areaOf(overlapOf({ first: visible, second: stage }));
  return inside >= areaOf(stage) * smallestContentShare;
}

function hasCaption(sceneBoxes: HTMLElement[]): boolean {
  return sceneBoxes.some((sceneBox) =>
    [...sceneBox.querySelectorAll("*")].some(
      (element) =>
        isCaption(element) &&
        isShown(element) &&
        element.textContent.trim() !== "",
    ),
  );
}

export function isCaptionOnly(options: {
  sceneBoxes: HTMLElement[];
  stage: Box;
}): boolean {
  const { sceneBoxes, stage } = options;
  if (!hasCaption(sceneBoxes)) return false;
  return !sceneBoxes.some((sceneBox) =>
    [...sceneBox.querySelectorAll("*")].some((element) =>
      isContent({ element, sceneBox, stage }),
    ),
  );
}
