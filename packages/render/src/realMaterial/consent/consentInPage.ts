export interface ConsentWords {
  container: string;
  text: string;
  buttons: string[];
}

export function clickConsentButton(options: {
  words: ConsentWords;
  insideConsentFrame: boolean;
}): boolean {
  const container = new RegExp(options.words.container, "i");
  const consentText = new RegExp(options.words.text, "i");
  const buttons = options.words.buttons.map(
    (source) => new RegExp(source, "i"),
  );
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
  const marksOf = (element: Element): string =>
    [
      element.id,
      element.getAttribute("class") ?? "",
      element.getAttribute("aria-label") ?? "",
      element.getAttribute("data-testid") ?? "",
    ].join(" ");
  const inConsentBox = (element: Element): boolean => {
    for (
      let current: Element | null = element;
      current !== null;
      current = current.parentElement
    ) {
      if (container.test(marksOf(current))) return true;
      const isDialog =
        current.getAttribute("role") === "dialog" ||
        current.getAttribute("aria-modal") === "true" ||
        current.tagName === "DIALOG";
      if (isDialog && consentText.test(current.textContent)) return true;
    }
    return false;
  };
  const labelOf = (element: Element): string => {
    const value =
      element instanceof HTMLInputElement ? element.value : element.textContent;
    return value
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[.!]+$/, "");
  };
  const candidates = [
    ...document.querySelectorAll(
      "button, [role='button'], a, input[type='button'], input[type='submit']",
    ),
  ].filter(
    (element) =>
      isVisible(element) &&
      (options.insideConsentFrame || inConsentBox(element)),
  );
  for (const pattern of buttons) {
    const match = candidates.find((element) => pattern.test(labelOf(element)));
    if (match instanceof HTMLElement) {
      setTimeout(() => {
        match.click();
      }, 0);
      return true;
    }
  }
  return false;
}

export function hideConsentLayers(words: ConsentWords): number {
  const container = new RegExp(words.container, "i");
  const consentText = new RegExp(words.text, "i");
  const viewportArea = window.innerWidth * window.innerHeight;
  const hide = (element: HTMLElement): void => {
    element.style.setProperty("display", "none", "important");
  };
  let hidden = 0;
  const covers: HTMLElement[] = [];
  for (const element of document.querySelectorAll("body *")) {
    if (!(element instanceof HTMLElement)) continue;
    const style = getComputedStyle(element);
    if (style.display === "none") continue;
    const layered = style.position === "fixed" || style.position === "sticky";
    const isDialog =
      element.getAttribute("role") === "dialog" ||
      element.getAttribute("aria-modal") === "true";
    const marks = [
      element.id,
      element.getAttribute("class") ?? "",
      element.getAttribute("aria-label") ?? "",
      element.getAttribute("src") ?? "",
      element.getAttribute("name") ?? "",
      element.getAttribute("title") ?? "",
    ].join(" ");
    const text = element.textContent;
    const rect = element.getBoundingClientRect();
    const saysConsent = text.length < 4000 && consentText.test(text);
    const marked = container.test(marks);
    const isConsent =
      layered || isDialog || element.tagName === "IFRAME"
        ? marked || saysConsent
        : marked && (saysConsent || element.shadowRoot !== null);
    const isEmptyCover =
      layered &&
      text.trim() === "" &&
      rect.width * rect.height >= viewportArea * 0.9;
    if (isConsent) {
      hide(element);
      hidden += 1;
    } else if (isEmptyCover) {
      covers.push(element);
    }
  }
  if (hidden > 0) {
    covers.forEach(hide);
    for (const element of [document.documentElement, document.body]) {
      if (getComputedStyle(element).overflowY === "hidden") {
        element.style.setProperty("overflow", "visible", "important");
      }
      if (getComputedStyle(element).position === "fixed") {
        element.style.setProperty("position", "static", "important");
      }
    }
  }
  return hidden;
}

export function consentStillVisible(words: ConsentWords): boolean {
  const consentText = new RegExp(words.text, "i");
  const container = new RegExp(words.container, "i");
  for (const element of document.querySelectorAll("body *")) {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const layered =
      style.position === "fixed" ||
      style.position === "sticky" ||
      element.getAttribute("role") === "dialog" ||
      element.getAttribute("aria-modal") === "true" ||
      container.test(`${element.id} ${element.getAttribute("class") ?? ""}`);
    if (
      layered &&
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      rect.width > 0 &&
      rect.height > 0 &&
      consentText.test(element.textContent)
    ) {
      return true;
    }
  }
  return false;
}
