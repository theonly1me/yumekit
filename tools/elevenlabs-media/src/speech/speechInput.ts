import { z } from "zod";

const unitInterval = z.number().min(0).max(1);

export const speechInput = {
  text: z.string().trim().min(1),
  output_directory: z.string().min(1),
  file_stem: z
    .string()
    .regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/)
    .refine((value) => !value.includes("..")),
  model: z.string().optional(),
  voice: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/)
    .optional()
    .describe("The voice id from the voice setting, also a cloned voice"),
  language_code: z
    .string()
    .regex(/^[a-z]{2}$/)
    .optional()
    .describe("ISO 639-1 code of the language, for models that take it"),
  speed: z.number().positive().optional(),
  stability: unitInterval.optional(),
  similarity_boost: unitInterval.optional(),
  style: unitInterval.optional(),
  pronunciations: z
    .record(z.string().min(1), z.string().min(1))
    .optional()
    .describe('A word and how it sounds, for example {"Hoshi": "hoe she"}'),
  instructions: z.string().optional(),
};

export const voiceSettingNames = [
  "speed",
  "stability",
  "similarity_boost",
  "style",
] as const;
