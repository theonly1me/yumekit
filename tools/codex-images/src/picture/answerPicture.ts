import { realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, sep } from "node:path";

const pictureExtension = ".png";
const fileTimeSlackMilliseconds = 2_000;

function pathsAfter(options: { answer: string; prefix: string }): string[] {
  const { prefix } = options;
  if (prefix === "") return [];
  return options.answer
    .split(prefix)
    .slice(1)
    .flatMap((rest) => {
      const end = rest.toLowerCase().indexOf(pictureExtension);
      return end === -1
        ? []
        : [`${prefix}${rest.slice(0, end + pictureExtension.length)}`];
    });
}

async function realPathOf(path: string): Promise<string | undefined> {
  try {
    return await realpath(path);
  } catch {
    return undefined;
  }
}

function isInside(options: { folder: string; path: string }): boolean {
  const fromFolder = relative(options.folder, options.path);
  return (
    fromFolder !== "" &&
    !isAbsolute(fromFolder) &&
    fromFolder.split(sep)[0] !== ".."
  );
}

async function isNewFile(options: {
  path: string;
  turnStartedAt: number;
}): Promise<boolean> {
  try {
    const file = await stat(options.path);
    return (
      file.isFile() &&
      file.mtimeMs >= options.turnStartedAt - fileTimeSlackMilliseconds
    );
  } catch {
    return false;
  }
}

export async function answerPictureOf(options: {
  answer: string;
  codexHome: string;
  turnStartedAt: number;
}): Promise<string | undefined> {
  const realHome = await realPathOf(options.codexHome);
  if (realHome === undefined) return undefined;
  const named = new Set(
    [options.codexHome, realHome].flatMap((prefix) =>
      pathsAfter({ answer: options.answer, prefix }),
    ),
  );
  for (const path of named) {
    const realPicture = await realPathOf(path);
    if (
      realPicture !== undefined &&
      isInside({ folder: realHome, path: realPicture }) &&
      (await isNewFile({
        path: realPicture,
        turnStartedAt: options.turnStartedAt,
      }))
    ) {
      return realPicture;
    }
  }
  return undefined;
}
