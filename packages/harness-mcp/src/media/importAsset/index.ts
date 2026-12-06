import { copyFile, rm } from "node:fs/promises";
import { basename, extname, isAbsolute, join } from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { applyEditsResult } from "../../applyEditsResult.js";
import type { HarnessContext } from "../../context.js";
import { failureResult } from "../../results.js";
import { assetFilesFolder, projectFileOf } from "../assetFiles.js";
import { extensionsByKind, importedMediaOf } from "../importedMedia.js";
import { assetMarkOf } from "../markInputs.js";
import {
  givenSpeechOf,
  importedSpeechOf,
  speechLineOf,
} from "./speechWords.js";
import {
  importAssetInput,
  importOriginOf,
  type ImportAssetInput,
} from "./importAssetInput.js";

function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

async function speechOfRequest(options: {
  speech: NonNullable<ImportAssetInput["speech"]>;
  path: string;
  durationFrames: number | undefined;
  framesPerSecond: number;
}) {
  const given = await givenSpeechOf({
    speech: options.speech,
    durationSeconds: (options.durationFrames ?? 0) / options.framesPerSecond,
  });
  if (!given.ok) return given;
  return importedSpeechOf({ ...options, speech: given.value });
}

async function importAsset(options: {
  context: HarnessContext;
  request: ImportAssetInput;
}): Promise<CallToolResult> {
  const { context, request } = options;
  const extension = extname(request.source_path).toLowerCase();
  const permitted: readonly string[] = extensionsByKind[request.kind];
  if (!permitted.includes(extension)) {
    return failureResult({
      kind: "file-type-not-supported",
      message: `A ${request.kind} asset cannot have the extension "${extension}".`,
      hint: `Give a file with one of these extensions: ${permitted.join(", ")}.`,
    });
  }
  if (request.speech !== undefined && request.kind !== "audio") {
    return failureResult({
      kind: "speech-not-audio",
      message: `Only audio has speech, and this file is of kind ${request.kind}.`,
      hint: 'Give speech only with kind "audio".',
    });
  }
  if (!isAbsolute(request.source_path)) {
    return failureResult({
      kind: "source-path-not-absolute",
      message: `"${request.source_path}" is not an absolute path.`,
      hint: "Give the full path of the file, for example /Users/name/Pictures/logo.png.",
    });
  }
  if (
    context.store.read().assets.some((asset) => asset.id === request.asset_id)
  ) {
    return failureResult({
      kind: "id-in-use",
      message: `The asset "${request.asset_id}" already exists.`,
      hint: "Choose another asset_id. Call list_assets to see the ids in use.",
    });
  }
  const destination = join(
    assetFilesFolder(context.store.folder),
    `${request.asset_id}${extension}`,
  );
  try {
    await copyFile(request.source_path, destination);
  } catch (error) {
    if (!isMissingFile(error)) throw error;
    return failureResult({
      kind: "source-not-found",
      message: `The file "${request.source_path}" does not exist.`,
      hint: "Check the path with the user, then call import_asset again.",
    });
  }
  const originalName = request.original_name ?? basename(request.source_path);
  const imported = await importedMediaOf({
    file: destination,
    extension,
    kind: request.kind,
    framesPerSecond: context.store.read().project.framesPerSecond,
  });
  if (!imported.ok) {
    await rm(destination, { force: true });
    return failureResult(imported.failure);
  }
  const speech =
    request.speech === undefined
      ? undefined
      : await speechOfRequest({
          speech: request.speech,
          path: destination,
          durationFrames: imported.value.durationFrames,
          framesPerSecond: context.store.read().project.framesPerSecond,
        });
  if (speech?.ok === false) {
    await rm(destination, { force: true });
    return failureResult(speech.failure);
  }
  return applyEditsResult({
    store: context.store,
    edits: [
      {
        kind: "addAsset",
        asset: {
          id: request.asset_id,
          kind: request.kind,
          label: originalName.slice(0, 200),
          file: projectFileOf({
            projectFolder: context.store.folder,
            path: destination,
          }),
          ...imported.value,
          ...(request.marks === undefined || request.marks.length === 0
            ? {}
            : { marks: request.marks.map(assetMarkOf) }),
          source: {
            kind: "import",
            originalName,
            ...(request.origin === undefined
              ? {}
              : {
                  origin: importOriginOf({
                    origin: request.origin,
                    fileName: originalName,
                  }),
                }),
            ...(speech === undefined
              ? {}
              : { spokenText: speech.value.spokenText }),
          },
        },
        ...(speech === undefined ? {} : { words: speech.value.words }),
      },
    ],
    line: `File "${originalName}" imported as asset "${request.asset_id}".${speech === undefined ? "" : ` ${speechLineOf(speech.value)}`}`,
    data: {
      asset_id: request.asset_id,
      kind: request.kind,
      ...(imported.value.durationFrames === undefined
        ? {}
        : { duration_frames: imported.value.durationFrames }),
      ...(speech === undefined
        ? {}
        : {
            word_count: speech.value.words.words.length,
            words_are_estimated: speech.value.estimated,
          }),
    },
  });
}

export function registerImportAsset(context: HarnessContext): void {
  context.tools.add({
    name: "import_asset",
    description:
      "Copy an image, audio, video, or font file of the user into the project and add it as an asset. Use the asset id in scene props, for example assetId of image-pan. The result gives duration_frames for audio and video. For a file that the person did not make, such as a music track or a sound effect from a service, give origin, so credits.md lists it. For a voice, also give speech: its words, or words_file with timings that already exist, so yumekit stores word timings for captions and cues.",
    inputSchema: importAssetInput,
    run: ({ input: request }) => importAsset({ context, request }),
  });
}
