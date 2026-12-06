import { join } from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { applyEditsResult } from "../applyEditsResult.js";
import type { HarnessContext } from "../context.js";
import type { ProgressListener } from "../harness/toolTable.js";
import { idInput } from "../inputs.js";
import { findAsset } from "../lookups.js";
import {
  failureResult,
  type HarnessFailure,
  type Outcome,
} from "../results.js";
import { assetFilesFolder, wordsInFrames } from "./assetFiles.js";
import { checkedWordsOf } from "./importAsset/speechWords.js";
import { mediaFailureOf } from "./mediaFailures.js";
import {
  readWordsFile,
  wordsFileDescription,
  type FileWord,
} from "./wordsFile/index.js";

type TimedWords = Outcome<FileWord[], HarnessFailure>;

async function serverWordsOf(options: {
  context: HarnessContext;
  assetId: string;
  assetFile: string;
  text: string | undefined;
  onProgress: ProgressListener | undefined;
}): Promise<TimedWords> {
  const { context, text, onProgress } = options;
  if (text === undefined) {
    return {
      ok: false,
      failure: {
        kind: "speech-text-missing",
        message: "align_words needs text or words_file.",
        hint: "Give the exact words that the audio speaks in text, or a file of word timings in words_file.",
      },
    };
  }
  const ran = await context.mediaTools.run({
    capability: "align",
    input: { audio_path: join(context.store.folder, options.assetFile), text },
    outputDirectory: assetFilesFolder(context.store.folder),
    fileStem: options.assetId,
    ...(onProgress === undefined ? {} : { onProgress }),
  });
  if (!ran.ok) return { ok: false, failure: mediaFailureOf(ran.failure) };
  const { words } = ran.value.result;
  return words === undefined
    ? {
        ok: false,
        failure: {
          kind: "media-tool-invalid-result",
          message: "The align tool returned no word timings.",
          hint: "Use another server with the align capability from list_media_tools, and tell the user.",
        },
      }
    : { ok: true, value: words };
}

export async function fileWordsOf(options: {
  path: string;
  durationSeconds: number;
}): Promise<TimedWords> {
  const read = await readWordsFile(options);
  if (!read.ok) return read;
  const failure = checkedWordsOf({
    words: read.value,
    durationSeconds: options.durationSeconds,
  });
  return failure === undefined ? read : { ok: false, failure };
}

async function alignWords(options: {
  context: HarnessContext;
  assetId: string;
  text: string | undefined;
  wordsFile: string | undefined;
  replaceEstimate: boolean;
  onProgress: ProgressListener | undefined;
}): Promise<CallToolResult> {
  const { context, assetId, text, onProgress } = options;
  const snapshot = context.store.read();
  const found = findAsset({ snapshot, assetId });
  if (!found.ok) return failureResult(found.failure);
  const asset = found.value;
  if (asset.kind !== "audio") {
    return failureResult({
      kind: "asset-not-audio",
      message: `The asset "${assetId}" is of kind ${asset.kind}. Only audio has word timings.`,
      hint: "Call list_assets with kind audio and use one of those ids.",
    });
  }
  const mayReplace = options.replaceEstimate && asset.source.kind === "import";
  if (asset.hasWords && !mayReplace) {
    return failureResult({
      kind: "asset-has-words",
      message: `The asset "${assetId}" already has word timings.`,
      hint:
        asset.source.kind === "import"
          ? "Give replace_estimate true to replace the timings that the import estimated."
          : "Read them with get_asset_words. Make the speech again with generate_asset if the words changed.",
    });
  }
  const timed =
    options.wordsFile === undefined
      ? await serverWordsOf({
          context,
          assetId,
          assetFile: asset.file,
          text,
          onProgress,
        })
      : await fileWordsOf({
          path: options.wordsFile,
          durationSeconds:
            (asset.durationFrames ?? 0) / snapshot.project.framesPerSecond,
        });
  if (!timed.ok) return failureResult(timed.failure);
  const words = timed.value;
  return applyEditsResult({
    store: context.store,
    edits: [
      {
        kind: "setAssetWords",
        assetId,
        words: wordsInFrames({
          words,
          framesPerSecond: snapshot.project.framesPerSecond,
        }),
      },
    ],
    line: `${String(words.length)} word timings stored for "${assetId}"${options.wordsFile === undefined ? "" : ` from ${options.wordsFile}, at no cost`}.`,
    data: { asset_id: assetId, word_count: words.length },
  });
}

export function registerAlignWords(context: HarnessContext): void {
  context.tools.add({
    name: "align_words",
    description:
      "Store exact word timings for a speech asset. Captions, WordCaptions, useWordCues, and get_asset_words read them. When the timings exist in a file, for example a transcription that you or the person already have, give words_file: it costs nothing and calls no server. Otherwise give text, and a server with the align capability makes the timings, for example elevenlabs or openai, at a price. For a voice that you imported, give replace_estimate true to replace the timings that the import estimated.",
    inputSchema: {
      asset_id: idInput("The id of the speech asset."),
      text: z
        .string()
        .min(1)
        .optional()
        .describe(
          "The exact words that the audio speaks. Needed without words_file.",
        ),
      words_file: z.string().min(1).optional().describe(wordsFileDescription),
      replace_estimate: z
        .boolean()
        .optional()
        .describe(
          "Replace the word timings of an imported voice. Timings that a speech server made stay.",
        ),
    },
    run: ({
      input: { asset_id, text, words_file, replace_estimate },
      onProgress,
    }) =>
      alignWords({
        context,
        assetId: asset_id,
        text,
        wordsFile: words_file,
        replaceEstimate: replace_estimate ?? false,
        onProgress,
      }),
  });
}
