import { z } from "zod";

export const listedVideoFileSchema = z.object({
  folder: z.enum(["exports", "renders"]),
  fileName: z.string().min(1),
  path: z.string().min(1),
  bytes: z.number().nonnegative(),
  modifiedAt: z.string(),
});

export const listedVideoFilesSchema = z.object({
  files: z.array(listedVideoFileSchema),
});

export const fileLinkSchema = z.object({
  folder: z.enum(["exports", "renders"]),
  file_name: z.string().min(1),
  stream_url: z.string().min(1),
  download_url: z.string().min(1),
  expires_at: z.string().min(1),
});

export type ListedVideoFile = z.infer<typeof listedVideoFileSchema>;
export type FileLink = z.infer<typeof fileLinkSchema>;
