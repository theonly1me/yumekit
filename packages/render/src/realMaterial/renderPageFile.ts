import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { launchBrowser } from "../browser/launchBrowser.js";
import { fail, succeed, type Outcome } from "../outcome.js";
import type { MaterialFailure } from "./materialFailure.js";

export interface RenderPageFileRequest {
  file: string;
  destination: string;
  widthPixels: number;
  heightPixels: number;
  waitSeconds: number;
}

export async function renderPageFile(
  request: RenderPageFileRequest,
): Promise<Outcome<{ file: string; title: string }, MaterialFailure>> {
  const launched = await launchBrowser();
  if (!launched.ok)
    return fail({ ...launched.failure, kind: "browser-not-installed" });
  const browser = launched.value;
  const url = pathToFileURL(request.file).href;
  try {
    const page = await browser.newPage({
      viewport: { width: request.widthPixels, height: request.heightPixels },
      deviceScaleFactor: 1,
    });
    const loaded = await page
      .goto(url, { waitUntil: "load", timeout: 45_000 })
      .then(() => undefined)
      .catch((error: unknown) =>
        error instanceof Error ? error : new Error(String(error)),
      );
    if (loaded !== undefined) {
      return fail({
        kind: "page-not-loaded",
        url,
        message: `The page ${request.file} did not load: ${loaded.message.split("\n")[0] ?? ""}.`,
        hint: "Check that the file is a complete HTML page.",
      });
    }
    await page
      .waitForLoadState("networkidle", { timeout: 15_000 })
      .catch(() => undefined);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.waitForTimeout(request.waitSeconds * 1000);
    await mkdir(dirname(request.destination), { recursive: true });
    await page.screenshot({
      path: request.destination,
      clip: {
        x: 0,
        y: 0,
        width: request.widthPixels,
        height: request.heightPixels,
      },
    });
    return succeed({
      file: request.destination,
      title: (await page.title()).trim(),
    });
  } finally {
    await browser.close();
  }
}
