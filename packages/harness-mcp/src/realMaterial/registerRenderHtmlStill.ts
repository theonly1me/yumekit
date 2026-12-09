import {
  basename,
  extname,
  isAbsolute,
  join,
  relative,
  resolve,
} from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { renderPageFile } from "@yumekit/render";
import { z } from "zod";
import type { HarnessContext } from "../context.js";
import { idInput } from "../inputs.js";
import { assetFilesFolder } from "../media/assetFiles.js";
import { failureResult } from "../results.js";
import { addMaterialAsset, assetIdInUse } from "./addMaterialAsset.js";
import { materialFailureOf } from "./materialFailures.js";

const renderHtmlStillInput = {
  html_path: z
    .string()
    .min(1)
    .describe(
      "The HTML file to draw: a path inside the project folder, relative to it or absolute.",
    ),
  asset_id: idInput("The id of the new image asset."),
  width_pixels: z
    .int()
    .min(240)
    .max(3840)
    .optional()
    .describe("The width of the picture and the page. Default 1080."),
  height_pixels: z
    .int()
    .min(240)
    .max(3840)
    .optional()
    .describe(
      "The height of the picture and the page. Default 1920, a tall cover.",
    ),
  wait_seconds: z
    .number()
    .min(0)
    .max(10)
    .optional()
    .describe("Time to wait after the page and its fonts load. Default 0.5."),
};

type RenderHtmlStillInput = z.infer<z.ZodObject<typeof renderHtmlStillInput>>;

function isInside(options: { folder: string; path: string }): boolean {
  const inside = relative(options.folder, options.path);
  return inside !== "" && !inside.startsWith("..") && !isAbsolute(inside);
}

async function renderHtmlStill(options: {
  context: HarnessContext;
  input: RenderHtmlStillInput;
}): Promise<CallToolResult> {
  const { context, input } = options;
  const folder = context.store.folder;
  const file = resolve(folder, input.html_path);
  const extension = extname(file).toLowerCase();
  if (
    !isInside({ folder, path: file }) ||
    ![".html", ".htm"].includes(extension)
  ) {
    return failureResult({
      kind: "invalid-value",
      message: `"${input.html_path}" is not an HTML file inside the project folder ${folder}.`,
      hint: "Write the page as a .html file inside the project folder, and give its path.",
    });
  }
  const inUse = assetIdInUse({ context, assetId: input.asset_id });
  if (inUse !== undefined) return inUse;
  const widthPixels = input.width_pixels ?? 1080;
  const heightPixels = input.height_pixels ?? 1920;
  const drawn = await renderPageFile({
    file,
    destination: join(assetFilesFolder(folder), `${input.asset_id}.png`),
    widthPixels,
    heightPixels,
    waitSeconds: input.wait_seconds ?? 0.5,
  });
  if (!drawn.ok) return failureResult(materialFailureOf(drawn.failure));
  const name = basename(file);
  return addMaterialAsset({
    context,
    assetId: input.asset_id,
    file: drawn.value.file,
    label: `Page: ${drawn.value.title.length > 0 ? drawn.value.title : name}`,
    origin: undefined,
    line: `"${name}" drawn as asset "${input.asset_id}", ${String(widthPixels)} by ${String(heightPixels)} pixels. Look at it with preview_assets.`,
    data: { html_path: relative(folder, file) },
  });
}

export function registerRenderHtmlStill(context: HarnessContext): void {
  context.tools.add({
    name: "render_html_still",
    description:
      "Draw an HTML file of the project folder in a headless Chromium, at a size in pixels (default 1080 by 1920), and add the picture as a PNG image asset. Use it for a cover or a title card that you write as a page. The page can load its own fonts and pictures. It waits for the fonts. It costs nothing.",
    inputSchema: renderHtmlStillInput,
    run: ({ input }) => renderHtmlStill({ context, input }),
  });
}
