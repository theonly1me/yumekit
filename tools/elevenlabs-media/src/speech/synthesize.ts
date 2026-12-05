import { z } from "zod";
import {
  sendToElevenLabs,
  type ApiFailure,
  type ApiOptions,
} from "../elevenLabsApi.ts";
import type { Outcome } from "../results.ts";
import { sampleRate } from "./wavFile.ts";
import type { Alignment } from "./wordTimes.ts";

const alignmentSchema = z.object({
  characters: z.array(z.string()),
  character_start_times_seconds: z.array(z.number()),
  character_end_times_seconds: z.array(z.number()),
});

const timedSpeech = z.object({
  audio_base64: z.base64(),
  alignment: alignmentSchema.nullish(),
});

export interface TimedSpeech {
  pcm: Buffer;
  alignment: Alignment | undefined;
}

export async function synthesizeWithTimes(
  options: ApiOptions & { voice: string; body: object },
): Promise<Outcome<TimedSpeech, ApiFailure | { kind: "invalid-audio" }>> {
  const sent = await sendToElevenLabs({
    ...options,
    path: `/v1/text-to-speech/${encodeURIComponent(options.voice)}/with-timestamps?output_format=pcm_${String(sampleRate)}`,
  });
  if (!sent.ok) return sent;
  try {
    const parsed = timedSpeech.safeParse(await sent.value.json());
    if (parsed.success && parsed.data.audio_base64 !== "") {
      return {
        ok: true,
        value: {
          pcm: Buffer.from(parsed.data.audio_base64, "base64"),
          alignment: parsed.data.alignment ?? undefined,
        },
      };
    }
  } catch {
    return { ok: false, failure: { kind: "invalid-audio" } };
  }
  return { ok: false, failure: { kind: "invalid-audio" } };
}
