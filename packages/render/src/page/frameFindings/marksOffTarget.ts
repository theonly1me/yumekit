import { areaOf, isShown } from "./box.js";
import { isPicture, paintsBackground } from "./paints.js";
import { textRunsOf } from "./textRuns.js";

function showsContent(target: HTMLElement): boolean {
  if (textRunsOf(target).length > 0) return true;
  return [...target.querySelectorAll("*")].some(
    (element) =>
      (isPicture(element) || paintsBackground(element)) &&
      isShown(element) &&
      areaOf(element.getBoundingClientRect()) > 0,
  );
}

export function marksOffTargetOf(sceneBox: HTMLElement): string[] {
  return [...sceneBox.querySelectorAll<HTMLElement>("[data-mark]")].flatMap(
    (mark) => {
      if (!isShown(mark)) return [];
      const target = mark.querySelector<HTMLElement>(
        ":scope > [data-mark-target]",
      );
      if (target !== null && showsContent(target)) return [];
      return [`${mark.dataset["mark"] ?? ""} mark`.trim()];
    },
  );
}
