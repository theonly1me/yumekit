const landscape = { aspect_ratio: "16:9" } as const;
const landscapeFiveSeconds = { ...landscape, duration: 5 } as const;
const standard = { ...landscapeFiveSeconds, resolution: "720p" } as const;
const audio = { generate_audio: true } as const;

export const providerDefaults = {
  "minimax-h3": { ...landscapeFiveSeconds, resolution: "768p" },
  "minimax-h3-fast": { ...landscapeFiveSeconds, resolution: "768p" },
  "minimax-h3-normal": { ...landscapeFiveSeconds, resolution: "768p" },
  "grok-imagine-video-1.5": { ...landscape, duration: 8, resolution: "480p" },
  "seedance-2": { ...standard, ...audio },
  "seedance-2-fast": { ...standard, ...audio },
  "seedance-2-mini": standard,
  "veo-3.1": { ...landscape, resolution: "720p", quality: "fast" },
  "seedance-2.5": { ...standard, ...audio },
  "seedance-2.5-flash": { ...standard, ...audio },
  "kling-v3": { ...landscapeFiveSeconds, resolution: "pro", sound: true },
  "kling-v4": standard,
  "kling-v4-flash": standard,
  "wan-3.0": standard,
  "wan-3.0-prime": standard,
  "happyhorse-1.1": standard,
  "minimax-h3-max": { duration: 5, resolution: "768p" },
  "minimax-h3-max-turbo": { duration: 5, resolution: "768p" },
  "gemini-omni-1.1-flash": standard,
  "gemini-omni-1.2-flash": standard,
  "magi-2": { ...landscapeFiveSeconds, ...audio, resolution: "1080p" },
};
