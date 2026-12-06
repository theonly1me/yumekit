import { duckingDefaults, duckingLimits, type Ducking } from "@yumekit/project";
import { z } from "zod";

export const wireDuckingFields = {
  depth_db: z
    .number()
    .min(duckingLimits.depthDecibels.min)
    .max(duckingLimits.depthDecibels.max)
    .optional()
    .describe(
      `The most the music gets quieter while the voice speaks, in decibels. Default ${String(duckingDefaults.depthDecibels)}: a light duck. Use 6 for a music bed that must stay present, and 14 to 18 for a voice that must stand far above a busy track.`,
    ),
  threshold_db: z
    .number()
    .min(duckingLimits.thresholdDecibels.min)
    .max(duckingLimits.thresholdDecibels.max)
    .optional()
    .describe(
      `The level of the voice track, in dBFS, above which the music ducks. Default ${String(duckingDefaults.thresholdDecibels)}. Raise it to -30 when breaths or room noise of the voice duck the music.`,
    ),
  attack_ms: z
    .number()
    .min(duckingLimits.attackMilliseconds.min)
    .max(duckingLimits.attackMilliseconds.max)
    .optional()
    .describe(
      `How fast the music goes down when the voice starts, in milliseconds. Default ${String(duckingDefaults.attackMilliseconds)}.`,
    ),
  release_ms: z
    .number()
    .min(duckingLimits.releaseMilliseconds.min)
    .max(duckingLimits.releaseMilliseconds.max)
    .optional()
    .describe(
      `How fast the music comes back after the voice stops, in milliseconds. Default ${String(duckingDefaults.releaseMilliseconds)}. Use 600 to 1000 so the music does not pump up in each short pause.`,
    ),
};

export const wireDucking = z.strictObject(wireDuckingFields);

type WireDucking = z.infer<typeof wireDucking>;

export function duckingOfWire(wire: WireDucking): Ducking {
  return {
    ...(wire.depth_db === undefined ? {} : { depthDecibels: wire.depth_db }),
    ...(wire.threshold_db === undefined
      ? {}
      : { thresholdDecibels: wire.threshold_db }),
    ...(wire.attack_ms === undefined
      ? {}
      : { attackMilliseconds: wire.attack_ms }),
    ...(wire.release_ms === undefined
      ? {}
      : { releaseMilliseconds: wire.release_ms }),
  };
}

export function wireDuckingOf(ducking: Ducking): WireDucking {
  return {
    ...(ducking.depthDecibels === undefined
      ? {}
      : { depth_db: ducking.depthDecibels }),
    ...(ducking.thresholdDecibels === undefined
      ? {}
      : { threshold_db: ducking.thresholdDecibels }),
    ...(ducking.attackMilliseconds === undefined
      ? {}
      : { attack_ms: ducking.attackMilliseconds }),
    ...(ducking.releaseMilliseconds === undefined
      ? {}
      : { release_ms: ducking.releaseMilliseconds }),
  };
}
