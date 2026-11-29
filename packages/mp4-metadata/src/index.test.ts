import { expect, it } from "vitest";
import { readMp4Facts } from "./index.js";

it("preserves the fractional duration from a movie header in clock ticks", () => {
  const bytes = Buffer.alloc(36);
  bytes.writeUInt32BE(36, 0);
  bytes.write("moov", 4);
  bytes.writeUInt32BE(28, 8);
  bytes.write("mvhd", 12);
  bytes.writeUInt32BE(24000, 28);
  bytes.writeUInt32BE(1001, 32);
  expect(readMp4Facts(bytes)).toEqual({ durationSeconds: 1001 / 24000 });
  expect(readMp4Facts(bytes.subarray(0, 32))).toEqual({});
});
