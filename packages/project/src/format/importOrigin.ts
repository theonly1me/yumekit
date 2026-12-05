import { z } from "zod";

const shortText = z.string().trim().min(1).max(200);

export const importOriginSchema = z.strictObject({
  service: shortText,
  itemId: shortText,
  title: shortText.exactOptional(),
  creators: z.array(shortText).min(1).max(20).exactOptional(),
  part: shortText.exactOptional(),
  license: z.string().trim().min(1).max(500).exactOptional(),
  model: shortText.exactOptional(),
  voice: shortText.exactOptional(),
  credits: z.number().min(0).exactOptional(),
  sourceUrl: z
    .url({ protocol: /^https?$/ })
    .max(2000)
    .exactOptional(),
});

export type ImportOrigin = z.infer<typeof importOriginSchema>;
