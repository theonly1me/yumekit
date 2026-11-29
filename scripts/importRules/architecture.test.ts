import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { permittedImports } from "./dependencyTable.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));

it("documents every permitted package import and its type-only restriction", async () => {
  const design = await readFile(
    join(root, "docs/design/01-architecture.md"),
    "utf8",
  );
  const table =
    design.split("## Dependency rules")[1]?.split("\n\n", 4)[2] ?? "";
  const rows = table
    .split("\n")
    .slice(2)
    .map((line) => {
      const [, owner, imports] = line.split("|");
      return [owner?.trim().replaceAll("`", ""), imports?.trim()];
    });
  const expected = Object.entries(permittedImports).map(
    ([owner, permissions]) => [
      owner,
      permissions
        .map(
          (rule) =>
            `${rule.typesOnly ? "types only from " : ""}\`${rule.importName.replace("@yumekit/", "")}\``,
        )
        .join(", ") || "nothing from yumekit",
    ],
  );
  expect(Object.fromEntries(rows)).toEqual(Object.fromEntries(expected));
});

it("gives each contributor scope one set of instructions for both agents", async () => {
  const scopes = [
    ".",
    "apps",
    "docs",
    "packages",
    "tools",
    "scripts",
    "skills",
    "packages/harness-mcp/src/critic",
  ];
  for (const entry of await readdir(join(root, "packages"), {
    withFileTypes: true,
  })) {
    if (entry.isDirectory()) scopes.push(`packages/${entry.name}`);
  }
  for (const scope of scopes) {
    expect(
      (await readFile(join(root, scope, "AGENTS.md"), "utf8")).trim().length,
    ).toBeGreaterThan(0);
    expect(
      (await readFile(join(root, scope, "CLAUDE.md"), "utf8")).trim(),
    ).toBe("@AGENTS.md");
  }
});
