import { z } from "zod";

const numberField = z.number().optional();

const fileItem = z.looseObject({
  text: z.string().optional(),
  word: z.string().optional(),
  punctuated_word: z.string().optional(),
  type: z.string().optional(),
  start: numberField,
  end: numberField,
  start_seconds: numberField,
  end_seconds: numberField,
});

const itemList = z.array(z.unknown());
const withWords = z.looseObject({ words: itemList });
const withSegments = z.looseObject({
  segments: z.array(z.looseObject({ words: itemList.optional() })),
});
const withTranscripts = z.looseObject({ transcripts: z.array(withWords) });
const withChannels = z.looseObject({
  results: z.looseObject({
    channels: z
      .array(z.looseObject({ alternatives: z.array(withWords).min(1) }))
      .min(1),
  }),
});

const typesThatAreNotWords = new Set(["spacing", "audio_event"]);

export interface FileWord {
  text: string;
  start_seconds: number;
  end_seconds: number;
}

function itemsOf(json: unknown): unknown[] | undefined {
  const list = itemList.safeParse(json);
  if (list.success) return list.data;
  const words = withWords.safeParse(json);
  if (words.success) return words.data.words;
  const segments = withSegments.safeParse(json);
  if (segments.success) {
    return segments.data.segments.flatMap((segment) => segment.words ?? []);
  }
  const transcripts = withTranscripts.safeParse(json);
  if (transcripts.success) {
    return transcripts.data.transcripts.flatMap((entry) => entry.words);
  }
  const channels = withChannels.safeParse(json);
  return channels.success
    ? channels.data.results.channels[0]?.alternatives[0]?.words
    : undefined;
}

function fileWordOf(item: unknown): FileWord | undefined {
  const parsed = fileItem.safeParse(item);
  if (!parsed.success) return undefined;
  const entry = parsed.data;
  if (entry.type !== undefined && typesThatAreNotWords.has(entry.type)) {
    return undefined;
  }
  const text = (entry.punctuated_word ?? entry.text ?? entry.word ?? "").trim();
  const start = entry.start_seconds ?? entry.start;
  const end = entry.end_seconds ?? entry.end;
  if (text === "" || start === undefined || end === undefined) return undefined;
  return { text, start_seconds: start, end_seconds: end };
}

export function wordListOf(json: unknown): FileWord[] {
  return (itemsOf(json) ?? []).flatMap((item) => {
    const word = fileWordOf(item);
    return word === undefined ? [] : [word];
  });
}
