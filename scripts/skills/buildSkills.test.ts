import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, onTestFinished } from "vitest";
import { buildSkills } from "./buildSkills.ts";

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "yumekit-skills-"));
  onTestFinished(() => rm(root, { recursive: true, force: true }));
  const skill = join(root, "skills", "continuity");
  await mkdir(skill, { recursive: true });
  await writeFile(
    join(skill, "SKILL.md"),
    "---\nname: continuity\n---\n\nCount the red lanterns.\n",
  );
  const manifest = join(skill, "delivery.json");
  const brain = () =>
    readFile(join(root, "packages/brain/src/skillText.generated.ts"), "utf8");
  const harness = () =>
    readFile(
      join(root, "packages/harness-mcp/src/skillText.generated.ts"),
      "utf8",
    );
  return { root, skill, manifest, brain, harness };
}

it("delivers a new Markdown skill to its readers and removes deleted passages on rebuild", async () => {
  const { root, skill, manifest, brain, harness } = await fixture();
  await writeFile(
    manifest,
    JSON.stringify({ critic: ["SKILL.md"], guide: ["SKILL.md"] }),
  );
  await buildSkills(root);
  expect(await brain()).toContain('critic: string = "Count the red lanterns."');
  expect(await brain()).toContain('lead: string = ""');
  expect(await harness()).toContain(
    'guide: string = "Count the red lanterns."',
  );
  await rm(skill, { recursive: true });
  await buildSkills(root);
  expect(await brain()).not.toContain("red lanterns");
  expect(await harness()).not.toContain("red lanterns");
});

it("rejects an unknown reader, duplicate delivery, and missing reference", async () => {
  const { root, manifest } = await fixture();
  for (const entry of [
    { unknown: ["SKILL.md"] },
    { critic: ["SKILL.md", "SKILL.md"] },
    { mcp: ["references/missing.md"] },
  ]) {
    await writeFile(manifest, JSON.stringify(entry));
    await expect(buildSkills(root)).rejects.toThrow();
  }
});
