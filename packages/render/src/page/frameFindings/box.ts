export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const edgeTolerancePixels = 2;

export function areaOf(box: Box): number {
  return Math.max(0, box.right - box.left) * Math.max(0, box.bottom - box.top);
}

export function isOutside(options: { rect: Box; stage: Box }): boolean {
  const { rect, stage } = options;
  return (
    rect.left < stage.left - edgeTolerancePixels ||
    rect.top < stage.top - edgeTolerancePixels ||
    rect.right > stage.right + edgeTolerancePixels ||
    rect.bottom > stage.bottom + edgeTolerancePixels
  );
}

export function coversStage(options: { clip: Box; stage: Box }): boolean {
  const { clip, stage } = options;
  return (
    clip.left <= stage.left + edgeTolerancePixels &&
    clip.top <= stage.top + edgeTolerancePixels &&
    clip.right >= stage.right - edgeTolerancePixels &&
    clip.bottom >= stage.bottom - edgeTolerancePixels
  );
}

export function overlapOf(options: { first: Box; second: Box }): Box {
  const { first, second } = options;
  return {
    left: Math.max(first.left, second.left),
    top: Math.max(first.top, second.top),
    right: Math.min(first.right, second.right),
    bottom: Math.min(first.bottom, second.bottom),
  };
}

export function isShown(element: Element): boolean {
  return element.checkVisibility({
    opacityProperty: true,
    visibilityProperty: true,
  });
}

function isClipping(element: Element): boolean {
  const style = getComputedStyle(element);
  return style.overflowX !== "visible" || style.overflowY !== "visible";
}

export function visiblePartOf(options: {
  rect: Box;
  element: Element;
  sceneBox: HTMLElement;
  stage: Box;
}): Box | undefined {
  let visible: Box = options.rect;
  let ancestor: Element | null = options.element;
  while (ancestor !== null && ancestor !== options.sceneBox) {
    const clip = ancestor.getBoundingClientRect();
    if (isClipping(ancestor) && !coversStage({ clip, stage: options.stage })) {
      visible = overlapOf({ first: visible, second: clip });
    }
    ancestor = ancestor.parentElement;
  }
  const isEmpty =
    visible.right <= visible.left || visible.bottom <= visible.top;
  return isEmpty ? undefined : visible;
}
