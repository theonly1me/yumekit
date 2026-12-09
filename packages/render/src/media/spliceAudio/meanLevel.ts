import { runFfmpeg } from "../runFfmpeg.js";

export async function meanLevelOf(options: {
  file: string;
  startSeconds: number;
  durationSeconds: number;
}): Promise<number | undefined> {
  const measured = await runFfmpeg({
    arguments: [
      ...["-hide_banner", "-nostats", "-ss", String(options.startSeconds)],
      ...["-t", String(options.durationSeconds), "-i", options.file],
      ...["-vn", "-af", "volumedetect", "-f", "null", "-"],
    ],
    target: undefined,
    message: `FFmpeg cannot measure the level of "${options.file}".`,
    hint: "Check that the file is a complete audio file.",
  });
  if (!measured.ok) return undefined;
  const match = /mean_volume: (-?[\d.]+) dB/.exec(measured.value.stderr);
  const level = Number(match?.[1]);
  return match === null || !Number.isFinite(level) ? undefined : level;
}
