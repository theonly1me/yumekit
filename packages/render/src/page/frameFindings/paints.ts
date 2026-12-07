const captionSelector =
  '[data-overlay="word-captions"], [data-caption-band], [data-short-caption], [data-caption]';
const intendedOverlapSelector = '[data-overlap="intended"]';
const longestName = 30;

export function isCaption(element: Element): boolean {
  return element.closest(captionSelector) !== null;
}

export function isIntendedOverlap(element: Element): boolean {
  return element.closest(intendedOverlapSelector) !== null;
}

export function isPicture(element: Element): boolean {
  return (
    element instanceof HTMLImageElement ||
    element instanceof HTMLVideoElement ||
    element instanceof HTMLCanvasElement
  );
}

function hasOwnText(element: Element): boolean {
  return [...element.childNodes].some(
    (node) =>
      node.nodeType === Node.TEXT_NODE &&
      (node.textContent ?? "").trim() !== "",
  );
}

function alphaOf(color: string): number {
  if (color === "transparent") return 0;
  const match = /^rgba?\(([^)]*)\)$/.exec(color);
  if (match === null) return 1;
  const [, channels = ""] = match;
  const parts = channels.split(/[\s,/]+/).filter((part) => part !== "");
  const [, , , alpha] = parts;
  return alpha === undefined ? 1 : Number.parseFloat(alpha);
}

export function paintsBackground(element: Element): boolean {
  const style = getComputedStyle(element);
  return style.backgroundImage !== "none" || alphaOf(style.backgroundColor) > 0;
}

export function isDrawnShape(element: Element): boolean {
  return (
    element instanceof SVGGraphicsElement && !(element instanceof SVGSVGElement)
  );
}

export function paints(element: Element): boolean {
  if (isPicture(element) || isDrawnShape(element)) return true;
  if (element instanceof SVGSVGElement) return false;
  return paintsBackground(element) || hasOwnText(element);
}

export function nameOf(element: Element): string {
  if (isDrawnShape(element)) return `svg ${element.tagName.toLowerCase()}`;
  const overlay = element.getAttribute("data-overlay");
  if (overlay !== null) return overlay;
  const text = element.textContent.trim().replaceAll(/\s+/g, " ");
  if (text !== "") return text.slice(0, longestName);
  const alt = element.getAttribute("alt");
  if (alt !== null && alt !== "") return alt.slice(0, longestName);
  return element.tagName.toLowerCase();
}
