export interface PageBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PageFacts {
  title: string;
  heightCssPixels: number;
  stickyTopCssPixels: number;
  boxes: { text: string; box: PageBox | null }[];
}

export function readPageFacts(texts: string[]): PageFacts {
  const isVisible = (element: Element): boolean => {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return (
      rect.width > 0 &&
      rect.height > 0 &&
      style.visibility !== "hidden" &&
      style.display !== "none"
    );
  };
  const textBoxOf = (wanted: string): PageBox | null => {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    for (
      let node = walker.nextNode();
      node !== null;
      node = walker.nextNode()
    ) {
      const start = (node.textContent ?? "").toLowerCase().indexOf(wanted);
      const parent = node.parentElement;
      if (start < 0 || parent === null || !isVisible(parent)) continue;
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, start + wanted.length);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      return {
        x: rect.left + window.scrollX,
        y: rect.top + window.scrollY,
        width: rect.width,
        height: rect.height,
      };
    }
    return null;
  };
  const boxOf = (text: string): PageBox | null => {
    const wanted = text.toLowerCase();
    const exact = textBoxOf(wanted);
    if (exact !== null) return exact;
    let best: Element | null = null;
    let bestLength = Number.POSITIVE_INFINITY;
    for (const element of document.body.querySelectorAll("*")) {
      const own = (element.textContent || "").toLowerCase();
      if (!own.includes(wanted) || !isVisible(element)) continue;
      if (own.length < bestLength) {
        best = element;
        bestLength = own.length;
      }
    }
    if (best === null) return null;
    const rect = best.getBoundingClientRect();
    return {
      x: rect.left + window.scrollX,
      y: rect.top + window.scrollY,
      width: rect.width,
      height: rect.height,
    };
  };
  let stickyTop = 0;
  for (const element of document.body.querySelectorAll("*")) {
    const position = getComputedStyle(element).position;
    if (position !== "fixed" && position !== "sticky") continue;
    const rect = element.getBoundingClientRect();
    if (
      rect.top <= 1 &&
      rect.width >= window.innerWidth * 0.5 &&
      isVisible(element)
    ) {
      stickyTop = Math.max(
        stickyTop,
        Math.min(rect.bottom, window.innerHeight * 0.3),
      );
    }
  }
  return {
    title: document.title,
    heightCssPixels: document.documentElement.scrollHeight,
    stickyTopCssPixels: stickyTop,
    boxes: texts.map((text) => ({ text, box: boxOf(text) })),
  };
}
