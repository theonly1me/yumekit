import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { skillFileFrom } from "./skillFile.js";

describe("skillFileFrom", () => {
  it("finds the shipped skill above the folder of the built command", async () => {
    const root = await mkdtemp(join(tmpdir(), "yumekit-skill-"));
    const skill = join(root, "skills", "yumekit", "SKILL.md");
    const commandFolder = join(
      root,
      "lib",
      "node_modules",
      "@yumekit",
      "cli",
      "dist",
    );
    await mkdir(join(root, "skills", "yumekit"), { recursive: true });
    await mkdir(commandFolder, { recursive: true });
    await writeFile(skill, "# yumekit\n");

    expect(await skillFileFrom(commandFolder)).toBe(skill);
  });

  it("gives nothing when no folder above has the skill", async () => {
    const root = await mkdtemp(join(tmpdir(), "yumekit-no-skill-"));

    expect(await skillFileFrom(root)).toBeUndefined();
  });
});
