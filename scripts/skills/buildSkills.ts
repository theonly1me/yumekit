import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { collectSkills } from "./collectSkills.ts";

async function writeModule(options: {
  path: string;
  entries: Record<string, string>;
}) {
  const lines = Object.entries(options.entries)
    .map(
      ([name, text]) =>
        `export const ${name}: string = ${JSON.stringify(text)};\n`,
    )
    .join("");
  const current = await readFile(options.path, "utf8").catch(
    (error: unknown) => {
      if (error instanceof Error && "code" in error && error.code === "ENOENT")
        return undefined;
      throw error;
    },
  );
  if (current === lines) return;
  await mkdir(dirname(options.path), { recursive: true });
  const temporary = `${options.path}.${randomUUID()}.tmp`;
  await writeFile(temporary, lines);
  await rename(temporary, options.path);
}

export async function buildSkills(root: string) {
  const { lead, helper, critic, guide, mcp } = await collectSkills(
    join(root, "skills"),
  );
  await Promise.all([
    writeModule({
      path: join(root, "packages/brain/src/skillText.generated.ts"),
      entries: { lead, helper, critic },
    }),
    writeModule({
      path: join(root, "packages/harness-mcp/src/skillText.generated.ts"),
      entries: { guide, mcp },
    }),
  ]);
}
