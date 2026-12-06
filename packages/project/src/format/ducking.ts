export const duckingLimits = {
  depthDecibels: { min: 1, max: 30 },
  thresholdDecibels: { min: -60, max: -10 },
  attackMilliseconds: { min: 1, max: 1000 },
  releaseMilliseconds: { min: 20, max: 5000 },
} as const;

export const duckingDefaults = {
  depthDecibels: 10,
  thresholdDecibels: -40,
  attackMilliseconds: 15,
  releaseMilliseconds: 300,
} as const;

export interface DuckingSettings {
  depthDecibels: number;
  thresholdDecibels: number;
  attackMilliseconds: number;
  releaseMilliseconds: number;
}

export function duckingSettingsOf(
  ducking: Partial<DuckingSettings> | undefined,
): DuckingSettings {
  return { ...duckingDefaults, ...ducking };
}
