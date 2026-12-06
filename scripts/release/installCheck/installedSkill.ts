import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { brokenSkillLinksOf } from "../skillLinks.ts";
import { runOrStop } from "./processes.ts";

export async function checkInstalledSkill(options: {
  yumekit: string;
  place: { cwd: string; environment: NodeJS.ProcessEnv };
}): Promise<string> {
  const printed = await runOrStop({
    command: options.yumekit,
    args: ["skill"],
    ...options.place,
  });
  const [skillFile = ""] = printed.split("\n");
  const folder = dirname(skillFile);
  const names = await readdir(folder, { recursive: true });
  const paths = names.map((name) => relative(folder, join(folder, name)));
  const files = await Promise.all(
    paths
      .filter((path) => path.endsWith(".md"))
      .map(async (path) => ({
        path,
        text: await readFile(join(folder, path), "utf8"),
      })),
  );
  const broken = brokenSkillLinksOf({ files, paths });
  if (!paths.includes("SKILL.md") || broken.length > 0) {
    throw new Error(
      `The installed skill at ${folder} is not whole: ${broken.join(" ")}`,
    );
  }
  return `${String(files.length)} guide files`;
}
