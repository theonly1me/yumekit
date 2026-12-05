import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import type { HarnessContext } from "../../context.js";
import { failureResult, successResult } from "../../results.js";
import { searchCommons } from "./commonsApi.js";

const findInput = {
  query: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .describe(
      'Words to search for, for example "Sisyphus painting" or "lighthouse photograph 1900".',
    ),
  limit: z
    .int()
    .min(1)
    .max(20)
    .optional()
    .describe("The most files to give. Default 8."),
};

export function commonsFailure(error: unknown): CallToolResult {
  return failureResult({
    kind: "public-media-not-reached",
    message: `Wikimedia Commons did not answer: ${error instanceof Error ? error.message : String(error)}.`,
    hint: "Check the network, and try again in a minute.",
  });
}

async function findPublicMedia(options: {
  query: string;
  limit: number;
}): Promise<CallToolResult> {
  try {
    const found = await searchCommons(options);
    const free = found.filter((file) => file.isFree).slice(0, options.limit);
    return successResult({
      line: `${String(free.length)} public domain or CC0 pictures for "${options.query}". Look at preview_url before you import one with import_public_media.`,
      data: {
        files: free.map((file) => ({
          file_title: file.fileTitle,
          title: file.title,
          author: file.author,
          license: file.license,
          width_pixels: file.widthPixels,
          height_pixels: file.heightPixels,
          preview_url: file.previewUrl,
          page_url: file.pageUrl,
        })),
        left_out_for_license:
          found.length - found.filter((file) => file.isFree).length,
      },
    });
  } catch (error) {
    return commonsFailure(error);
  }
}

export function registerFindPublicMedia(context: HarnessContext): void {
  context.tools.add({
    name: "find_public_media",
    description:
      "Search Wikimedia Commons for pictures that are public domain or CC0: paintings, old photographs, maps, and drawings. It gives each file title with its author, license, size, a preview_url to look at, and its page. It is free and needs no key. Import a pick with import_public_media.",
    inputSchema: findInput,
    annotations: { readOnlyHint: true },
    run: ({ input }) =>
      findPublicMedia({ query: input.query, limit: input.limit ?? 8 }),
  });
}
