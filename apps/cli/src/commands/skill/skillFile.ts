import { access } from "node:fs/promises";
import { dirname, join } from "node:path";

const skillPath = join("skills", "yumekit", "SKILL.md");

export async function skillFileFrom(
  folder: string,
): Promise<string | undefined> {
  const candidate = join(folder, skillPath);
  const found = await access(candidate).then(
    () => true,
    () => false,
  );
  if (found) return candidate;
  const parent = dirname(folder);
  return parent === folder ? undefined : skillFileFrom(parent);
}
