import type { PictureSize } from "../png.js";
import type { AudioMix } from "./audioMix.js";
import { audioSampleRate } from "./audioMix.js";

const quiet = ["-hide_banner", "-loglevel", "error", "-y"];

const audioEncoding = [
  ["-c:a", "aac"],
  ["-b:a", "192k"],
  ["-ar", String(audioSampleRate)],
  ["-ac", "2"],
].flat();

const videoEncoding = [
  ["-c:v", "libx264"],
  ["-pix_fmt", "yuv420p"],
  ["-crf", "18"],
].flat();

export function partArgumentsOf(options: {
  framesPerSecond: number;
  destination: string;
  videoSize: PictureSize;
}): string[] {
  const frameRate = String(options.framesPerSecond);
  return [
    quiet,
    ["-f", "image2pipe"],
    ["-framerate", frameRate],
    ["-c:v", "png"],
    ["-i", "pipe:0"],
    [
      "-vf",
      `crop=${String(options.videoSize.widthPixels)}:${String(options.videoSize.heightPixels)}:0:0`,
    ],
    videoEncoding,
    ["-r", frameRate],
    ["-f", "mpegts", options.destination],
  ].flat();
}

export function joinArgumentsOf(options: {
  partList: string;
  audioMix: AudioMix | undefined;
  destination: string;
}): string[] {
  const { audioMix } = options;
  const audioInputs =
    audioMix?.inputFiles.flatMap((file) => ["-i", file]) ?? [];
  const audio =
    audioMix === undefined
      ? []
      : [
          ["-filter_complex", audioMix.filterGraph],
          ["-map", audioMix.outputLabel],
          audioEncoding,
        ].flat();
  return [
    quiet,
    ["-f", "concat", "-safe", "0", "-i", options.partList],
    audioInputs,
    ["-map", "0:v", "-c:v", "copy"],
    audio,
    ["-movflags", "+faststart", options.destination],
  ].flat();
}
