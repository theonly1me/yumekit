import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const targets = ["lead", "helper", "critic", "guide", "mcp"] as const;
type Target = (typeof targets)[number];

function isTarget(value: string): value is Target {
  return targets.some((target) => target === value);
}

function isFileList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(
      (path: unknown) =>
        typeof path === "string" &&
        /^(?:SKILL\.md|references\/(?:[\w-]+\/)*[\w-]+\.md)$/.test(path),
    )
  );
}

async function readPassages(folder: string) {
  const files = await readdir(folder);
  if (!files.includes("delivery.json")) return [];
  if (!files.includes("SKILL.md"))
    throw new Error(`Missing ${folder}/SKILL.md`);
  const manifest: unknown = JSON.parse(
    await readFile(join(folder, "delivery.json"), "utf8"),
  );
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Error(`Invalid delivery manifest in ${folder}`);
  }
  const passages: { target: Target; text: string }[] = [];
  for (const [target, paths] of Object.entries(manifest)) {
    if (
      !isTarget(target) ||
      !isFileList(paths) ||
      new Set(paths).size !== paths.length
    ) {
      throw new Error(`Invalid delivery entry ${target} in ${folder}`);
    }
    for (const path of paths) {
      const markdown = (await readFile(join(folder, path), "utf8")).replaceAll(
        "\r\n",
        "\n",
      );
      const body =
        path === "SKILL.md"
          ? markdown.replace(/^---\n[\s\S]*?\n---\n\n?/, "")
          : markdown;
      passages.push({ target, text: body.replace(/\n$/, "") });
    }
  }
  return passages;
}

export async function collectSkills(folder: string) {
  const entries = await readdir(folder, { withFileTypes: true });
  const names = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const ordered = [
    "yumekit",
    ...names.filter((name) => name !== "yumekit"),
  ].filter((name) => names.includes(name));
  const passages = (
    await Promise.all(ordered.map((name) => readPassages(join(folder, name))))
  ).flat();
  const textOf = (target: Target) =>
    passages
      .filter((part) => part.target === target)
      .map((part) => part.text)
      .join("\n\n");
  return {
    lead: textOf("lead"),
    helper: textOf("helper"),
    critic: textOf("critic"),
    guide: textOf("guide"),
    mcp: textOf("mcp"),
  };
}
