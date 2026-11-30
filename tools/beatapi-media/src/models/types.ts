export const wideAndTall = ["16:9", "9:16"] as const;
export const commonShapes = [...wideAndTall, "4:3", "3:4", "1:1"] as const;
export const cinemaShapes = [...commonShapes, "21:9"] as const;
export const veoQualities = ["fast", "lite", "quality"] as const;

export type VeoQuality = (typeof veoQualities)[number];

export interface Duration {
  minimum: number;
  maximum: number;
  default: number;
}

interface ResolutionPrice {
  resolution: string;
  usd: number;
}

export type Pricing =
  | {
      unit: "second";
      prices: readonly ResolutionPrice[];
      doubleAfter?: number;
    }
  | {
      unit: "call";
      defaultQuality: VeoQuality;
      prices: readonly (ResolutionPrice & { quality: VeoQuality })[];
    };

export interface VideoModel {
  id: string;
  label: string;
  duration: Duration;
  defaultResolution: string;
  aspectRatios: readonly string[];
  aspectRatioWithFrames?: true;
  firstFrameOnly?: true;
  maximumReferences?: number;
  referenceLimitAtResolution?: { resolution: string; maximum: number };
  durationLimitAtResolution?: { resolution: string; maximum: number };
  maximumPromptLength?: number;
  audioField?: "generate_audio" | "sound";
  pricing: Pricing;
}

export function perSecond(eightSecondPrices: Readonly<Record<string, number>>) {
  return {
    unit: "second",
    prices: Object.entries(eightSecondPrices).map(([resolution, usd]) => ({
      resolution,
      usd: usd / 8,
    })),
  } as const;
}
