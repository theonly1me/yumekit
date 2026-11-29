import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { SendRequest } from "./beatApi.ts";
import type { Outcome } from "./results.ts";

function outputUrlOf(value: string): URL | undefined {
  const url = URL.parse(value);
  if (
    url?.protocol !== "https:" ||
    url.port !== "" ||
    url.username !== "" ||
    url.password !== "" ||
    !["media.beatapi.io", "cdn.beatapi.io", "files.beatapi.io"].includes(
      url.hostname,
    )
  )
    return undefined;
  return url;
}

async function saveVideo(options: {
  bytes: Buffer;
  path: string;
  directory: string;
}) {
  await mkdir(options.directory, { recursive: true });
  const temporary = await mkdtemp(join(options.directory, ".beatapi-"));
  try {
    const pending = join(temporary, "video.mp4");
    await writeFile(pending, options.bytes);
    await rename(pending, options.path);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

export async function downloadVideo(options: {
  video: { url: string; id: string };
  directory: string;
  fileStem: string;
  sendRequest: SendRequest;
  signal: AbortSignal;
}): Promise<Outcome<string, { kind: "download-failed"; message: string }>> {
  const { video } = options;
  const directory = resolve(options.directory);
  const path = join(directory, `${options.fileStem}.mp4`);
  const failed = {
    ok: false,
    failure: {
      kind: "download-failed",
      message: `Could not save the video from BeatAPI task ${video.id}. The task finished and may have charged credits. Check it in the BeatAPI dashboard.`,
    },
  } as const;
  const url = outputUrlOf(video.url);
  if (url === undefined) return failed;
  try {
    const response = await options.sendRequest(
      new Request(url, {
        redirect: "error",
        signal: options.signal,
      }),
    );
    if (!response.ok) return failed;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length < 12 || bytes.toString("ascii", 4, 8) !== "ftyp")
      return failed;
    await saveVideo({ bytes, path, directory });
    return { ok: true, value: path };
  } catch {
    return failed;
  }
}
