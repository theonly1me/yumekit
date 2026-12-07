import { coversStage, isShown, type Box } from "./box.js";
import { isDrawnShape, isIntendedOverlap, nameOf, paints } from "./paints.js";
import { shortTextOf, textRunsOf, type TextRun } from "./textRuns.js";

export interface CoveredText {
  text: string;
  by: string;
}

interface SamplePoint {
  x: number;
  y: number;
  isInner: boolean;
}

interface CoverHits {
  all: number;
  inner: number;
}

const sampleColumns = 16;
const sampleRows = [0.125, 0.375, 0.625, 0.875];
const coveredShareByAPlate = 0.25;
const coveredShareByText = 0.1;
const leastInnerHitsOfAShape = 2;
const readableShareOfStageHeight = 0.03;

function samplePointsOf(rect: Box): SamplePoint[] {
  const width = rect.right - rect.left;
  const height = rect.bottom - rect.top;
  return sampleRows.flatMap((row) =>
    Array.from({ length: sampleColumns }, (...[, column]) => {
      const across = (column + 0.5) / sampleColumns;
      return {
        x: rect.left + across * width,
        y: rect.top + row * height,
        isInner: across > 0.25 && across < 0.75 && row > 0.25 && row < 0.75,
      };
    }),
  );
}

function coverAt(options: {
  run: TextRun;
  point: SamplePoint;
  stage: Box;
}): Element | undefined {
  const { run, point, stage } = options;
  const stack = document.elementsFromPoint(point.x, point.y);
  const own = stack.indexOf(run.element);
  if (own === -1) return undefined;
  return stack
    .slice(0, own)
    .find(
      (element) =>
        !run.element.contains(element) &&
        isShown(element) &&
        paints(element) &&
        !isIntendedOverlap(element) &&
        !coversStage({ clip: element.getBoundingClientRect(), stage }),
    );
}

function isReadable(options: { rects: Box[]; stage: Box }): boolean {
  const tallest = Math.max(
    0,
    ...options.rects.map((rect) => rect.bottom - rect.top),
  );
  const stageHeight = options.stage.bottom - options.stage.top;
  return tallest >= stageHeight * readableShareOfStageHeight;
}

function coversEnough(options: {
  cover: Element;
  share: number;
  stage: Box;
}): boolean {
  const coverRuns = [...options.cover.childNodes].flatMap((node) => {
    if (node.nodeType !== Node.TEXT_NODE || node.textContent?.trim() === "") {
      return [];
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    return [...range.getClientRects()];
  });
  const isReadableText =
    coverRuns.length > 0 &&
    isReadable({ rects: coverRuns, stage: options.stage });
  return (
    options.share >=
    (isReadableText ? coveredShareByText : coveredShareByAPlate)
  );
}

function hitsOf(options: {
  run: TextRun;
  stage: Box;
}): Map<Element, CoverHits> {
  const hits = new Map<Element, CoverHits>();
  for (const rect of options.run.rects) {
    for (const point of samplePointsOf(rect)) {
      const cover = coverAt({ run: options.run, point, stage: options.stage });
      if (cover === undefined) continue;
      const counted = hits.get(cover) ?? { all: 0, inner: 0 };
      hits.set(cover, {
        all: counted.all + 1,
        inner: counted.inner + (point.isInner ? 1 : 0),
      });
    }
  }
  return hits;
}

function coveredRunOf(options: {
  run: TextRun;
  stage: Box;
}): CoveredText | undefined {
  const { run, stage } = options;
  if (isIntendedOverlap(run.element)) return undefined;
  const pointCount = run.rects.length * sampleColumns * sampleRows.length;
  const readable = isReadable({ rects: run.rects, stage });
  const cover = [...hitsOf({ run, stage })]
    .filter(([element, counted]) =>
      isDrawnShape(element)
        ? counted.inner >= leastInnerHitsOfAShape
        : readable &&
          coversEnough({
            cover: element,
            share: counted.all / pointCount,
            stage,
          }),
    )
    .toSorted((...[first, second]) => second[1].all - first[1].all)
    .at(0);
  if (cover === undefined) return undefined;
  return { text: shortTextOf(run.text), by: nameOf(cover[0]) };
}

export function textCoveredOf(options: {
  sceneBox: HTMLElement;
  stage: Box;
}): CoveredText[] {
  return textRunsOf(options.sceneBox).flatMap((run) => {
    const covered = coveredRunOf({ run, stage: options.stage });
    return covered === undefined ? [] : [covered];
  });
}
