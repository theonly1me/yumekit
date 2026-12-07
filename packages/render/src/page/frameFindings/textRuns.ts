import { isShown, type Box } from "./box.js";

export interface TextRun {
  text: string;
  element: Element;
  rects: Box[];
}

const longestText = 40;

export function shortTextOf(text: string): string {
  return text.slice(0, longestText);
}

export function textRunsOf(sceneBox: HTMLElement): TextRun[] {
  const walker = document.createTreeWalker(sceneBox, NodeFilter.SHOW_TEXT);
  const runs: TextRun[] = [];
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const text = node.textContent?.trim() ?? "";
    const element = node.parentElement;
    if (text === "" || element === null || !isShown(element)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    runs.push({ text, element, rects: [...range.getClientRects()] });
  }
  return runs;
}
