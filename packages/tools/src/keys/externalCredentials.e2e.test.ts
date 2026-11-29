import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { keyFilePath, readKeyStates, saveKey } from "../index.js";
import {
  connectFixture,
  pricedServerCommand,
} from "../testing/mediaToolsFixture.js";

it("stops a key check if the saved connection cannot be read", async () => {
  const { tools } = await connectFixture({
    bundledServers: { voice: pricedServerCommand },
  });
  vi.stubEnv("YUMEKIT_PRICED_KEY", "yumekit-test-key-7f3a9c");
  await writeFile(keyFilePath(), "invalid-json-with-private-text");
  const check = await tools.checkKey("voice");
  expect(check.ok).toBe(false);
  expect(JSON.stringify(check)).toContain("Cannot read the user key file");
  expect(JSON.stringify(check)).not.toContain("private-text");
});

it("resolves a vault reference only for its user-configured command and observes rotation", async () => {
  const { tools, projectFolder } = await connectFixture({
    userFile: { mcpServers: { voice: pricedServerCommand } },
    beforeConnect: async () => {
      await saveKey({
        variable: "YUMEKIT_PRICED_KEY",
        value: "op://Media/Voice/token",
      });
    },
  });
  const bin = join(projectFolder, "bin");
  await mkdir(bin);
  const program = join(bin, "op");
  const referenceState = await readKeyStates({
    variables: ["YUMEKIT_PRICED_KEY"],
  });
  expect(referenceState).toEqual([
    { variable: "YUMEKIT_PRICED_KEY", source: "1password" },
  ]);
  vi.stubEnv("PATH", bin + ":" + (process.env["PATH"] ?? ""));
  await writeFile(program, "#!/bin/sh\nexit 1\n", { mode: 0o700 });
  const locked = await tools.checkKey("voice");
  expect(locked.ok).toBe(false);
  expect(JSON.stringify(locked)).toContain("unlock your vault");
  await writeFile(program, "#!/bin/sh\nprintf '%s' expired-key\n");
  expect(await tools.checkKey("voice")).toMatchObject({
    ok: true,
    value: { valid: false },
  });
  await writeFile(program, "#!/bin/sh\nprintf '%s' yumekit-test-key-7f3a9c\n");
  expect(await tools.checkKey("voice")).toMatchObject({
    ok: true,
    value: { valid: true },
  });
});

it("requires a local credential grant when the project defines the media command", async () => {
  const { tools } = await connectFixture({
    projectFile: { mcpServers: { voice: pricedServerCommand } },
    beforeConnect: () =>
      saveKey({
        variable: "YUMEKIT_PRICED_KEY",
        value: "op://Media/Voice/token",
      }),
  });
  const refused = await tools.checkKey("voice");
  expect(refused.ok).toBe(false);
  expect(JSON.stringify(refused)).toContain("user media-tools.json");
});
