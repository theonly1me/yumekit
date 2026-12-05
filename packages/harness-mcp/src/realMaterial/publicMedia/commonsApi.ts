import { z } from "zod";

const apiUrl = "https://commons.wikimedia.org/w/api.php";
export const commonsUserAgent =
  "yumekit (https://github.com/theonly1me/yumekit)";

const metadataField = z.object({ value: z.unknown() }).optional();

const imageInfoSchema = z.object({
  url: z.string(),
  descriptionurl: z.string(),
  width: z.number(),
  height: z.number(),
  mime: z.string(),
  thumburl: z.string().optional(),
  extmetadata: z
    .object({
      LicenseShortName: metadataField,
      License: metadataField,
      Artist: metadataField,
      ObjectName: metadataField,
    })
    .optional(),
});

const answerSchema = z.object({
  query: z
    .object({
      pages: z.record(
        z.string(),
        z.object({
          title: z.string(),
          index: z.number().optional(),
          imageinfo: z.array(imageInfoSchema).optional(),
        }),
      ),
    })
    .optional(),
});

export interface CommonsFile {
  fileTitle: string;
  title: string;
  author: string;
  license: string;
  isFree: boolean;
  pageUrl: string;
  fileUrl: string;
  previewUrl: string;
  widthPixels: number;
  heightPixels: number;
  mime: string;
}

export function plainTextOf(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<(\w+)[^>]*display:\s*none[^>]*>[^<]*<\/\1>/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isFreeLicense(options: {
  shortName: string;
  code: string;
}): boolean {
  const code = options.code.toLowerCase();
  const shortName = options.shortName.toLowerCase();
  return (
    code === "pd" ||
    code === "cc0" ||
    /^(public domain|pd\b|pd-|cc0)/.test(shortName)
  );
}

function titleOf(fileTitle: string): string {
  return fileTitle.replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, "");
}

function fileOf(options: {
  fileTitle: string;
  info: z.infer<typeof imageInfoSchema>;
}): CommonsFile {
  const { info } = options;
  const metadata = info.extmetadata;
  const license = plainTextOf(metadata?.LicenseShortName?.value);
  const objectName =
    plainTextOf(metadata?.ObjectName?.value).split(" title QS")[0] ?? "";
  return {
    fileTitle: options.fileTitle,
    title: (objectName.length > 0
      ? objectName
      : titleOf(options.fileTitle)
    ).slice(0, 200),
    author: plainTextOf(metadata?.Artist?.value).slice(0, 200) || "Unknown",
    license: license.length > 0 ? license : "Unknown",
    isFree: isFreeLicense({
      shortName: license,
      code: plainTextOf(metadata?.License?.value),
    }),
    pageUrl: info.descriptionurl,
    fileUrl: info.url,
    previewUrl: info.thumburl ?? info.url,
    widthPixels: info.width,
    heightPixels: info.height,
    mime: info.mime,
  };
}

async function askCommons(
  parameters: Record<string, string>,
): Promise<CommonsFile[]> {
  const url = new URL(apiUrl);
  for (const [name, value] of Object.entries({
    action: "query",
    format: "json",
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiextmetadatafilter: "LicenseShortName|License|Artist|ObjectName",
    ...parameters,
  })) {
    url.searchParams.set(name, value);
  }
  const response = await fetch(url, {
    headers: { "User-Agent": commonsUserAgent },
  });
  if (!response.ok) {
    throw new Error(`Wikimedia Commons answered ${String(response.status)}`);
  }
  const answer = answerSchema.parse(await response.json());
  return Object.values(answer.query?.pages ?? {})
    .sort((...[first, second]) => (first.index ?? 0) - (second.index ?? 0))
    .flatMap((page) => {
      const [info] = page.imageinfo ?? [];
      return info?.mime.startsWith("image/") === true
        ? [fileOf({ fileTitle: page.title, info })]
        : [];
    });
}

export function searchCommons(options: {
  query: string;
  limit: number;
}): Promise<CommonsFile[]> {
  return askCommons({
    generator: "search",
    gsrnamespace: "6",
    gsrsearch: `${options.query} filetype:bitmap`,
    gsrlimit: String(Math.min(50, options.limit * 4)),
    iiurlwidth: "640",
  });
}

export async function commonsFileOf(options: {
  fileTitle: string;
  widthPixels: number;
}): Promise<CommonsFile | undefined> {
  const [file] = await askCommons({
    titles: options.fileTitle,
    iiurlwidth: String(options.widthPixels),
  });
  return file;
}
