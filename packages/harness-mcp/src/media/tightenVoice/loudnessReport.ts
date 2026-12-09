import type { MixLoudness } from "@yumekit/render";

export function rounded(value: number): number {
  return Math.round(value * 100) / 100;
}

export function loudnessText(loudness: MixLoudness | undefined): string {
  return loudness === undefined
    ? "not measured"
    : `${loudness.integratedLufs.toFixed(1)} LUFS, true peak ${loudness.truePeakDecibels.toFixed(1)} dBTP`;
}

export function loudnessData(
  loudness: MixLoudness | undefined,
): { integrated_lufs: number; true_peak_db: number } | null {
  return loudness === undefined
    ? null
    : {
        integrated_lufs: rounded(loudness.integratedLufs),
        true_peak_db: rounded(loudness.truePeakDecibels),
      };
}

export function pausesText(options: {
  cutCount: number;
  longestPauseSeconds: number;
}): string {
  const limit = `${String(options.longestPauseSeconds)} seconds`;
  return options.cutCount === 0
    ? `with no pause longer than ${limit}`
    : `with ${String(options.cutCount)} long pause${options.cutCount === 1 ? "" : "s"} cut to ${limit}`;
}
