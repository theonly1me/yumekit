import { mkdir, readFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { Page } from "playwright-core";
import { launchBrowser } from "../browser/launchBrowser.js";
import { fail, succeed, type Outcome } from "../outcome.js";
import { pngSizeOf } from "../png.js";
import {
  dismissConsent,
  type ConsentOutcome,
} from "./consent/dismissConsent.js";
import type { MaterialFailure } from "./materialFailure.js";
import { readPageFacts, type PageBox } from "./pageFacts.js";

export interface CapturedPage {
  file: string;
  title: string;
  widthPixels: number;
  heightPixels: number;
  stickyTopPixels: number;
  consent: ConsentOutcome;
  boxes: { text: string; box: PageBox | null }[];
}

export interface CapturePageRequest {
  url: string;
  destination: string;
  widthCssPixels: number;
  widthPixels: number;
  findTexts: string[];
  waitSeconds: number;
  maxHeightPixels: number;
}

function scaled(options: { box: PageBox; ratio: number }): PageBox {
  const { box, ratio } = options;
  return {
    x: Math.round(box.x * ratio),
    y: Math.round(box.y * ratio),
    width: Math.round(box.width * ratio),
    height: Math.round(box.height * ratio),
  };
}

async function loadEveryPart(page: Page): Promise<void> {
  const height = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  const viewport = page.viewportSize()?.height ?? 800;
  for (let top = 0; top < height; top += viewport) {
    await page.evaluate((y) => {
      window.scrollTo(0, y);
    }, top);
    await page.waitForTimeout(120);
  }
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
}

const phoneUserAgent =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

const largestPhoneWidth = 600;

export async function capturePage(
  request: CapturePageRequest,
): Promise<Outcome<CapturedPage, MaterialFailure>> {
  const launched = await launchBrowser();
  if (!launched.ok)
    return fail({ ...launched.failure, kind: "browser-not-installed" });
  const browser = launched.value;
  const ratio = request.widthPixels / request.widthCssPixels;
  try {
    const page = await browser.newPage({
      viewport: {
        width: request.widthCssPixels,
        height: Math.round((request.widthCssPixels * 16) / 9),
      },
      deviceScaleFactor: ratio,
      ...(request.widthCssPixels <= largestPhoneWidth
        ? { isMobile: true, hasTouch: true, userAgent: phoneUserAgent }
        : {}),
    });
    const response = await page
      .goto(request.url, { waitUntil: "load", timeout: 45_000 })
      .catch((error: unknown) =>
        error instanceof Error ? error : new Error(String(error)),
      );
    if (
      response instanceof Error ||
      (response !== null && response.status() >= 400)
    ) {
      return fail({
        kind: "page-not-loaded",
        url: request.url,
        message: `The page ${request.url} did not load: ${response instanceof Error ? (response.message.split("\n")[0] ?? "") : `status ${String(response.status())}`}.`,
        hint: "Check the address in a browser. A page behind a sign-in cannot be captured.",
      });
    }
    await page
      .waitForLoadState("networkidle", { timeout: 15_000 })
      .catch(() => undefined);
    const firstConsent = await dismissConsent(page);
    await loadEveryPart(page);
    await page.waitForTimeout(request.waitSeconds * 1000);
    const lastConsent = await dismissConsent(page);
    const facts = await page.evaluate(readPageFacts, request.findTexts);
    const heightCss = Math.min(
      facts.heightCssPixels,
      Math.floor(request.maxHeightPixels / ratio),
    );
    await mkdir(dirname(request.destination), { recursive: true });
    await page.screenshot({
      path: request.destination,
      fullPage: true,
      clip: { x: 0, y: 0, width: request.widthCssPixels, height: heightCss },
    });
    const size = pngSizeOf(await readFile(request.destination));
    return succeed({
      file: request.destination,
      title: facts.title.trim(),
      ...size,
      stickyTopPixels: Math.round(facts.stickyTopCssPixels * ratio),
      consent: {
        action:
          firstConsent.action === "none"
            ? lastConsent.action
            : firstConsent.action,
        mayStillShow: lastConsent.mayStillShow,
      },
      boxes: facts.boxes.map((entry) => ({
        text: entry.text,
        box: entry.box === null ? null : scaled({ box: entry.box, ratio }),
      })),
    });
  } finally {
    await browser.close();
  }
}
