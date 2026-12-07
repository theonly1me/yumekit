import {
  areaOf,
  coversStage,
  isShown,
  overlapOf,
  visiblePartOf,
  type Box,
} from "./box.js";
import { isCaption, isPicture, nameOf, paintsBackground } from "./paints.js";

const smallestShareOfStage = 0.01;
const mostVisibleShare = 0.5;

function isPart(element: Element): boolean {
  return (
    isPicture(element) ||
    element instanceof SVGSVGElement ||
    paintsBackground(element)
  );
}

function isCutOff(options: {
  element: Element;
  sceneBox: HTMLElement;
  stage: Box;
}): boolean {
  const { element, sceneBox, stage } = options;
  const rect = element.getBoundingClientRect();
  if (coversStage({ clip: rect, stage })) return false;
  const visible = visiblePartOf({ rect, element, sceneBox, stage });
  if (visible === undefined) return false;
  const area = areaOf(visible);
  if (area < areaOf(stage) * smallestShareOfStage) return false;
  const inside = areaOf(overlapOf({ first: visible, second: stage }));
  return inside > 0 && inside / area < mostVisibleShare;
}

export function partsCutOffOf(options: {
  sceneBox: HTMLElement;
  stage: Box;
}): string[] {
  const { sceneBox, stage } = options;
  const found: Element[] = [];
  for (const element of sceneBox.querySelectorAll("*")) {
    if (found.some((part) => part.contains(element))) continue;
    if (!isPart(element) || isCaption(element) || !isShown(element)) continue;
    if (isCutOff({ element, sceneBox, stage })) found.push(element);
  }
  return found.map(nameOf);
}
