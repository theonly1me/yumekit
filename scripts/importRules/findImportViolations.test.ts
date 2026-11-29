import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, onTestFinished } from "vitest";
import { findImportViolations } from "./findImportViolations.ts";

const fixtureDependencies: Record<string, string[]> = {
  "packages/stage": ["scene", "project"],
  "packages/harness-mcp": ["scene-kit"],
  "packages/engine": ["harness-mcp", "render", "scene-kit"],
  "apps/cli": ["engine", "harness-mcp"],
};

async function workspaceWith(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "yumekit-imports-"));
  onTestFinished(() => rm(root, { recursive: true, force: true }));
  const packages = [
    "packages/scene",
    "packages/scene-kit",
    "packages/project",
    "packages/stage",
    "packages/render",
    "packages/harness-mcp",
    "packages/engine",
    "apps/cli",
    "tools/sample-media",
  ];
  for (const folder of packages) {
    await mkdir(join(root, folder), { recursive: true });
    const name = folder.startsWith("packages/")
      ? `@yumekit/${folder.slice(9)}`
      : `@yumekit/${folder.split("/")[1] ?? ""}`;
    await writeFile(
      join(root, folder, "package.json"),
      JSON.stringify({
        name,
        exports: { ".": "./dist/index.js", "./schemas": "./dist/schemas.js" },
        dependencies: Object.fromEntries(
          (fixtureDependencies[folder] ?? []).map((name) => [
            `@yumekit/${name}`,
            "workspace:*",
          ]),
        ),
      }),
    );
  }
  for (const [file, code] of Object.entries(files)) {
    await mkdir(dirname(join(root, file)), { recursive: true });
    await writeFile(join(root, file), code);
  }
  return root;
}

async function messagesOf(files: Record<string, string>): Promise<string[]> {
  const violations = await findImportViolations(await workspaceWith(files));
  return violations.map(
    (violation) =>
      `${violation.file}:${String(violation.line)} ${violation.message}`,
  );
}

describe("findImportViolations", () => {
  it("finds an import of a package that the table does not permit", async () => {
    await expect(
      messagesOf({
        "packages/stage/src/a.ts":
          'import { renderFrame } from "@yumekit/render";\n',
      }),
    ).resolves.toEqual([
      'packages/stage/src/a.ts:1 imports "@yumekit/render", which the dependency table does not permit for stage',
    ]);
  });

  it("accepts the imports that the table permits", async () => {
    await expect(
      messagesOf({
        "packages/stage/src/a.ts":
          'import { tween } from "@yumekit/scene";\nimport type { SceneClip } from "@yumekit/project";\n',
        "packages/harness-mcp/src/b.ts":
          'import { kitSceneSchemas } from "@yumekit/scene-kit/schemas";\n',
        "apps/cli/src/c.ts":
          'export { createHarnessServer } from "@yumekit/harness-mcp";\n',
        "packages/engine/src/d.ts":
          'import { createHarness } from "@yumekit/harness-mcp";\nimport { startPreviewServer } from "@yumekit/render";\nimport { kitSceneSchemas } from "@yumekit/scene-kit/schemas";\n',
        "apps/cli/src/e.ts": 'import { startEngine } from "@yumekit/engine";\n',
      }),
    ).resolves.toEqual([]);
  });

  it("finds an import into the engine that its row does not permit, and an import of the engine by another package", async () => {
    await expect(
      messagesOf({
        "packages/engine/src/a.ts":
          'import { tween } from "@yumekit/scene";\nimport { kitScenes } from "@yumekit/scene-kit";\n',
        "packages/harness-mcp/src/b.ts":
          'import { startEngine } from "@yumekit/engine";\n',
      }),
    ).resolves.toEqual([
      'packages/engine/src/a.ts:1 imports "@yumekit/scene", which the dependency table does not permit for engine',
      'packages/engine/src/a.ts:2 imports "@yumekit/scene-kit", which the dependency table does not permit for engine',
      'packages/harness-mcp/src/b.ts:1 imports "@yumekit/engine", which the dependency table does not permit for harness-mcp',
    ]);
  });

  it("finds a value import where the table permits only types", async () => {
    await expect(
      messagesOf({
        "packages/stage/src/a.ts":
          '\nimport { openProject } from "@yumekit/project";\n',
      }),
    ).resolves.toEqual([
      'packages/stage/src/a.ts:2 imports values from "@yumekit/project", but the dependency table permits only types',
    ]);
  });

  it("finds a file path inside another package, by name and by relative path", async () => {
    await expect(
      messagesOf({
        "packages/render/src/a.ts":
          'import "@yumekit/stage/dist/index.js";\nconst scene = await import("../../scene/src/index.js");\n',
      }),
    ).resolves.toEqual([
      'packages/render/src/a.ts:1 imports "@yumekit/stage/dist/index.js", a file path inside another package',
      'packages/render/src/a.ts:2 imports "../../scene/src/index.js", a file path outside its package',
    ]);
  });

  it("finds a Node module in the source of a browser package only", async () => {
    await expect(
      messagesOf({
        "packages/scene/src/a.ts":
          'import { readFile } from "node:fs/promises";\nimport path from "path";\n',
        "packages/scene/vitest.config.ts":
          'import { join } from "node:path";\n',
        "packages/render/src/b.ts": 'import { join } from "node:path";\n',
      }),
    ).resolves.toEqual([
      'packages/scene/src/a.ts:1 imports the Node module "node:fs/promises" into a browser package',
      'packages/scene/src/a.ts:2 imports the Node module "path" into a browser package',
    ]);
  });

  it("rejects an allowed runtime import declared only for development", async () => {
    const messages = await messagesOf({
      "packages/stage/package.json": JSON.stringify({
        name: "@yumekit/stage",
        exports: { ".": "./dist/index.js" },
        devDependencies: { "@yumekit/scene": "workspace:*" },
      }),
      "packages/stage/src/run.ts": 'export { tween } from "@yumekit/scene";',
      "packages/stage/src/run.test.ts":
        'import { tween } from "@yumekit/scene";',
    });
    expect(messages).toEqual([
      'packages/stage/src/run.ts:1 imports "@yumekit/scene" without declaring it in packages/stage/package.json',
    ]);
  });

  it("rejects a private export, a manifest cycle and a critic that imports an edit handler", async () => {
    const messages = await messagesOf({
      "packages/scene/package.json": JSON.stringify({
        name: "@yumekit/scene",
        dependencies: { "@yumekit/stage": "workspace:*" },
      }),
      "packages/stage/src/run.ts":
        'const scene = await import("@yumekit/scene");',
      "packages/harness-mcp/src/critic/clip/result.ts":
        'import "../../storyPlan/storeClipReview.js";',
    });
    expect(messages).toContain(
      'packages/stage/src/run.ts:1 imports "@yumekit/scene", which has no public export',
    );
    expect(messages).toContain(
      "packages/harness-mcp/src/critic/clip/result.ts:1 imports story-plan internals outside reviewContext",
    );
    expect(
      messages.some((message) => message.includes("dependency cycle:")),
    ).toBe(true);
  });

  it("finds no violation in this repository", async () => {
    const root = fileURLToPath(new URL("../..", import.meta.url));
    await expect(findImportViolations(root)).resolves.toEqual([]);
  });
});
