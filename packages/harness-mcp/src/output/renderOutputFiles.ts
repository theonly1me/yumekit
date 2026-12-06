import { join } from "node:path";
import type { ProjectSnapshot } from "@yumekit/project";
import {
  measureFileLoudness,
  measureTrackSound,
  renderVideo,
  type MixLoudness,
  type Outcome,
  type RenderedVideo,
  type RenderFailure,
  type RenderVideoOptions,
  type TrackSound,
} from "@yumekit/render";
import {
  linkOrCopy,
  platformFilesOf,
  smallerFileSuffixOf,
  type PlatformFile,
} from "./platformFiles.js";
import { uncreditedAssetIdsOf, writeCredits } from "./credits.js";

export interface RenderedOutputFiles {
  video: RenderedVideo;
  files: [PlatformFile, ...PlatformFile[]];
  creditsFile: string | undefined;
  uncreditedAssetIds: string[];
  loudness: MixLoudness | undefined;
  tracks: TrackSound[];
}

export type RenderOutputFilesOptions = Omit<
  RenderVideoOptions,
  "destination"
> & { snapshot: ProjectSnapshot };

export async function renderOutputFiles(
  options: RenderOutputFilesOptions,
): Promise<Outcome<RenderedOutputFiles, RenderFailure>> {
  const { snapshot, ...request } = options;
  const [first, ...others] = platformFilesOf({
    snapshot,
    outputId: request.outputId,
    rendersFolder: join(request.folder, "renders"),
    ...(request.smallerFile === undefined
      ? {}
      : { suffix: smallerFileSuffixOf(request.smallerFile.largestMegabytes) }),
  });
  const rendered = await renderVideo({ ...request, destination: first.file });
  if (!rendered.ok) return rendered;
  const video = rendered.value;
  for (const other of others) {
    await linkOrCopy({ from: video.file, to: other.file });
  }
  const creditsFile = await writeCredits({ snapshot, videoFile: video.file });
  const tracks = await measureTrackSound({
    folder: request.folder,
    outputId: request.outputId,
  });
  return {
    ok: true,
    value: {
      video,
      files: [{ ...first, file: video.file }, ...others],
      creditsFile,
      uncreditedAssetIds: uncreditedAssetIdsOf(snapshot),
      loudness: await measureFileLoudness(video.file),
      tracks: tracks.ok ? tracks.value : [],
    },
  };
}
