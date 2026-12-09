import { describe, expect, it } from "vitest";
import { loudnormFilterOf, loudnormMeasureOf } from "./loudnormFilter.js";

const target = { integratedLufs: -14, truePeakDecibels: -1.5, rangeLu: 11 };

const log = `[Parsed_loudnorm_1 @ 0x1]
{
	"input_i" : "-17.61",
	"input_tp" : "-1.00",
	"input_lra" : "0.90",
	"input_thresh" : "-27.61",
	"output_i" : "-14.91",
	"target_offset" : "0.91"
}`;

describe("the two passes of loudnorm", () => {
  it("gives the second pass the measured values of the first, in linear mode", () => {
    const measure = loudnormMeasureOf(log);
    if (measure === undefined) throw new Error("The log has a measure");

    expect(loudnormFilterOf({ target, measure })).toBe(
      "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=-17.61:measured_TP=-1.00:measured_LRA=0.90:measured_thresh=-27.61:offset=0.91:linear=true",
    );
  });

  it("reads no measure from silence, which loudnorm measures as -inf", () => {
    expect(
      loudnormMeasureOf(log.replace('"-17.61"', '"-inf"')),
    ).toBeUndefined();
  });
});
