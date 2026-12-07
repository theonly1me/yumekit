import { isOutside, visiblePartOf, type Box } from "./box.js";
import { shortTextOf, textRunsOf } from "./textRuns.js";

export function textOutsideOf(options: {
  sceneBox: HTMLElement;
  stage: Box;
}): string[] {
  const { sceneBox, stage } = options;
  return textRunsOf(sceneBox)
    .filter((run) =>
      run.rects.some((rect) => {
        const visible = visiblePartOf({
          rect,
          element: run.element,
          sceneBox,
          stage,
        });
        return visible !== undefined && isOutside({ rect: visible, stage });
      }),
    )
    .map((run) => shortTextOf(run.text));
}
