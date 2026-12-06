import { z } from "zod";
import type { HarnessFailure, Outcome } from "../results.js";

export const largestPictureCount = 16;
const defaultRangeCount = 8;

export const atSecondsInput = z
  .array(z.number().min(0))
  .min(1)
  .max(largestPictureCount)
  .optional();

export const rangeInput = z
  .strictObject({
    from_seconds: z.number().min(0).describe("The first time, in seconds."),
    to_seconds: z.number().min(0).describe("The last time, in seconds."),
    count: z
      .int()
      .min(2)
      .max(largestPictureCount)
      .optional()
      .describe(
        `How many evenly spaced pictures, from the first time to the last. Default ${String(defaultRangeCount)}.`,
      ),
  })
  .optional();

export type RangeInput = NonNullable<z.infer<typeof rangeInput>>;

function rangeSecondsOf(range: RangeInput): number[] {
  const count = range.count ?? defaultRangeCount;
  const step = (range.to_seconds - range.from_seconds) / (count - 1);
  return Array.from(
    { length: count },
    (...[, index]) => range.from_seconds + index * step,
  );
}

export function pickedFramesOf(options: {
  atSeconds: number[] | undefined;
  range: RangeInput | undefined;
  framesPerSecond: number;
}): Outcome<number[] | undefined, HarnessFailure> {
  const { atSeconds, range, framesPerSecond } = options;
  if (atSeconds !== undefined && range !== undefined) {
    return {
      ok: false,
      failure: {
        kind: "invalid-input",
        message: "Give at_seconds or range, not both.",
        hint: "Use at_seconds for chosen times, or range for evenly spaced times.",
      },
    };
  }
  if (range !== undefined && range.to_seconds < range.from_seconds) {
    return {
      ok: false,
      failure: {
        kind: "invalid-input",
        message: `The range ends at ${String(range.to_seconds)} seconds, before it starts at ${String(range.from_seconds)}.`,
        hint: "Give to_seconds at or after from_seconds.",
      },
    };
  }
  const seconds =
    atSeconds ?? (range === undefined ? undefined : rangeSecondsOf(range));
  return {
    ok: true,
    value: seconds?.map((time) => Math.round(time * framesPerSecond)),
  };
}
