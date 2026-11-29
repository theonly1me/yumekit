import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readWorkspaceManifests } from "../workspace/manifests.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const packages = await readWorkspaceManifests(root);
for (const entry of packages) {
  if (
    entry.files.includes("dist") &&
    existsSync(join(root, entry.folder, "tsconfig.json"))
  ) {
    await rm(join(root, entry.folder, "dist"), {
      recursive: true,
      force: true,
    });
  }
}
