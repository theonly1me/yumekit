import { z } from "zod";
import { sendToElevenLabs, type ApiOptions } from "./elevenLabsApi.ts";

export interface Voice {
  id: string;
  name: string;
  category: "cloned" | "professional" | "generated" | "premade" | "other";
}

const voiceList = z.object({
  voices: z.array(
    z.object({
      voice_id: z.string().min(1),
      name: z.string().min(1),
      category: z.string().nullish(),
    }),
  ),
});

const categoryOrder: Voice["category"][] = [
  "cloned",
  "professional",
  "generated",
  "premade",
  "other",
];

function categoryOf(category: string | null | undefined): Voice["category"] {
  return category === "cloned" ||
    category === "professional" ||
    category === "generated" ||
    category === "premade"
    ? category
    : "other";
}

export const voiceListPath = "/v2/voices?page_size=100";

export async function listVoices(options: ApiOptions): Promise<Voice[]> {
  const sent = await sendToElevenLabs({ ...options, path: voiceListPath });
  if (!sent.ok) return [];
  try {
    const parsed = voiceList.safeParse(await sent.value.json());
    if (!parsed.success) return [];
    return parsed.data.voices
      .map((voice) => ({
        id: voice.voice_id,
        name: voice.name,
        category: categoryOf(voice.category),
      }))
      .sort(
        (...[first, second]) =>
          categoryOrder.indexOf(first.category) -
          categoryOrder.indexOf(second.category),
      );
  } catch {
    return [];
  }
}
