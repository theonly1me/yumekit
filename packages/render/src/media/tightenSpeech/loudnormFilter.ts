import { z } from "zod";

export interface LoudnessTarget {
  integratedLufs: number;
  truePeakDecibels: number;
  rangeLu: number;
}

const measuredSchema = z.object({
  input_i: z.string(),
  input_tp: z.string(),
  input_lra: z.string(),
  input_thresh: z.string(),
  target_offset: z.string(),
});

export type LoudnormMeasure = z.infer<typeof measuredSchema>;

function isFiniteNumber(text: string): boolean {
  return Number.isFinite(Number(text));
}

export function loudnormMeasureOf(log: string): LoudnormMeasure | undefined {
  const start = log.lastIndexOf("{");
  const end = log.lastIndexOf("}");
  if (start < 0 || end < start) return undefined;
  try {
    const parsed = measuredSchema.safeParse(
      JSON.parse(log.slice(start, end + 1)),
    );
    if (!parsed.success) return undefined;
    return Object.values(parsed.data).every(isFiniteNumber)
      ? parsed.data
      : undefined;
  } catch {
    return undefined;
  }
}

export function loudnormFilterOf(options: {
  target: LoudnessTarget;
  measure: LoudnormMeasure | "print";
}): string {
  const { target, measure } = options;
  const base = `loudnorm=I=${String(target.integratedLufs)}:TP=${String(target.truePeakDecibels)}:LRA=${String(target.rangeLu)}`;
  if (measure === "print") return `${base}:print_format=json`;
  return `${base}:measured_I=${measure.input_i}:measured_TP=${measure.input_tp}:measured_LRA=${measure.input_lra}:measured_thresh=${measure.input_thresh}:offset=${measure.target_offset}:linear=true`;
}
