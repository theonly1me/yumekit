import { join } from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { capturePage } from "@yumekit/render";
import { z } from "zod";
import type { HarnessContext } from "../context.js";
import { idInput } from "../inputs.js";
import { assetFilesFolder } from "../media/assetFiles.js";
import { failureResult } from "../results.js";
import { addMaterialAsset, assetIdInUse } from "./addMaterialAsset.js";
import { materialFailureOf } from "./materialFailures.js";

const capturePageInput = {
  url: z.url({ protocol: /^https?$/ }).describe("The address of the page."),
  asset_id: idInput("The id of the new image asset."),
  width_css_pixels: z
    .int()
    .min(240)
    .max(1920)
    .optional()
    .describe(
      "The width of the browser window. Default 393, a phone. Use 1280 for a desktop page.",
    ),
  width_pixels: z
    .int()
    .min(240)
    .max(3840)
    .optional()
    .describe(
      "The width of the picture in pixels. Default 1080, the width of a tall video.",
    ),
  find_texts: z
    .array(z.string().trim().min(1).max(200))
    .max(20)
    .optional()
    .describe(
      "Texts on the page to find. The result gives the box of each one in pixels of the picture, for a DrawnBox or a scroll stop.",
    ),
  wait_seconds: z
    .number()
    .min(0)
    .max(20)
    .optional()
    .describe(
      "Time to wait after the page loads, for late pictures and motion. Default 1.5.",
    ),
  max_height_pixels: z
    .int()
    .min(500)
    .max(30_000)
    .optional()
    .describe(
      "The largest height of the picture. A longer page is cut. Default 12000.",
    ),
};

const consentLines = {
  rejected: "A cookie or consent banner was closed with its reject button.",
  accepted:
    "A cookie or consent banner was closed with its accept button, because it had no reject button.",
  hidden: "A cookie or consent banner was hidden.",
  none: "No cookie or consent banner was found.",
} as const;

const bannerMayShowLine =
  "A banner that mentions cookies or consent may still show. Check the picture with preview_assets, and capture again or use another page when it covers the text.";

type CapturePageInput = z.infer<z.ZodObject<typeof capturePageInput>>;

async function capturePageAsset(options: {
  context: HarnessContext;
  input: CapturePageInput;
}): Promise<CallToolResult> {
  const { context, input } = options;
  const inUse = assetIdInUse({ context, assetId: input.asset_id });
  if (inUse !== undefined) return inUse;
  const captured = await capturePage({
    url: input.url,
    destination: join(
      assetFilesFolder(context.store.folder),
      `${input.asset_id}.png`,
    ),
    widthCssPixels: input.width_css_pixels ?? 393,
    widthPixels: input.width_pixels ?? 1080,
    findTexts: input.find_texts ?? [],
    waitSeconds: input.wait_seconds ?? 1.5,
    maxHeightPixels: input.max_height_pixels ?? 12_000,
  });
  if (!captured.ok) return failureResult(materialFailureOf(captured.failure));
  const page = captured.value;
  const title = page.title.length > 0 ? page.title : input.url;
  return addMaterialAsset({
    context,
    assetId: input.asset_id,
    file: page.file,
    label: `Page: ${title}`,
    origin: {
      service: "a web page",
      itemId: input.url.slice(0, 200),
      title: title.slice(0, 200),
      sourceUrl: input.url,
    },
    line: `Page "${title}" captured as asset "${input.asset_id}", ${String(page.widthPixels)} by ${String(page.heightPixels)} pixels. ${consentLines[page.consent.action]}${page.consent.mayStillShow ? ` ${bannerMayShowLine}` : ""}`,
    data: {
      title,
      sticky_top_pixels: page.stickyTopPixels,
      consent_banner: page.consent.action,
      banner_may_show: page.consent.mayStillShow,
      boxes: page.boxes.map((entry) => ({
        text: entry.text,
        box:
          entry.box === null
            ? null
            : {
                x: entry.box.x,
                y: entry.box.y,
                width: entry.box.width,
                height: entry.box.height,
              },
      })),
    },
  });
}

export function registerCapturePage(context: HarnessContext): void {
  context.tools.add({
    name: "capture_page",
    description:
      "Take a screenshot of a whole web page at a phone width and add it as an image asset, for PageScroll in a code scene. The result gives the box of each text of find_texts in pixels of the picture, and sticky_top_pixels, the height of a header that stays at the top. Before the screenshot, it closes a cookie or consent banner with its reject button (or accept when it has no reject), and hides what stays. consent_banner says what it did, and banner_may_show is true when a banner may still be in the picture. The asset keeps the address as its source for credits.md. Pages behind a sign-in show the sign-in page.",
    inputSchema: capturePageInput,
    run: ({ input }) => capturePageAsset({ context, input }),
  });
}
