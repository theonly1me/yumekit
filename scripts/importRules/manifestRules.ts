import type { WorkspaceManifest } from "../workspace/manifests.ts";
import { permittedImports, tableRowOf } from "./dependencyTable.ts";
import type { FoundImport } from "./importsOfFile.ts";
import type { ImportViolation } from "./findImportViolations.ts";

function packageNameOf(importName: string) {
  return importName.split("/").slice(0, 2).join("/");
}

export function isExported(options: {
  manifest: WorkspaceManifest;
  name: string;
}) {
  const entry = "." + options.name.slice(options.manifest.name.length);
  const exports = options.manifest.exports;
  if (typeof exports === "string") return entry === ".";
  return (
    typeof exports === "object" &&
    exports !== null &&
    Object.hasOwn(exports, entry)
  );
}

export function declarationError(options: {
  found: FoundImport;
  file: string;
  owner: WorkspaceManifest;
  byName: Map<string, WorkspaceManifest>;
}): string | undefined {
  const { found, owner } = options;
  const name = packageNameOf(found.importName);
  const target = options.byName.get(name);
  if (!target || !isExported({ manifest: target, name: found.importName }))
    return `imports "${found.importName}", which has no public export`;
  const development =
    /(?:\.test\.[cm]?[jt]sx?$|(?:^|\/)testing\/)/.test(options.file) ||
    !options.file.startsWith("src/");
  if (
    Object.hasOwn(owner.dependencies, name) ||
    Object.hasOwn(owner.peerDependencies, name)
  )
    return undefined;
  if (development && Object.hasOwn(owner.devDependencies, name))
    return undefined;
  return `imports "${name}" without declaring it in ${owner.folder}/package.json`;
}

export function manifestViolations(
  packages: WorkspaceManifest[],
): ImportViolation[] {
  const byName = new Map(packages.map((entry) => [entry.name, entry]));
  const checked = new Set<string>();
  const violations: ImportViolation[] = [];
  function visit(options: { entry: WorkspaceManifest; path: string[] }) {
    const { entry, path } = options;
    const problem = (message: string) =>
      violations.push({
        file: `${entry.folder}/package.json`,
        line: 1,
        message,
      });
    if (path.includes(entry.name)) {
      problem(
        `has a workspace dependency cycle: ${[...path, entry.name].join(" -> ")}`,
      );
      return;
    }
    if (checked.has(entry.name)) return;
    checked.add(entry.name);
    const row = permittedImports[tableRowOf(entry.folder)];
    if (!row) problem("has no row in the dependency table");
    for (const name of Object.keys({
      ...entry.dependencies,
      ...entry.peerDependencies,
    }).filter((name) => name.startsWith("@yumekit/"))) {
      const target = byName.get(name);
      if (!target) {
        problem(`declares an unknown workspace package "${name}"`);
        continue;
      }
      const bundledProvider =
        entry.folder === "packages/tools" && target.folder.startsWith("tools/");
      if (
        !bundledProvider &&
        !row?.some(
          (permission) => packageNameOf(permission.importName) === name,
        )
      ) {
        problem(`declares "${name}" outside its dependency rule`);
      }
      visit({ entry: target, path: [...path, entry.name] });
    }
  }
  for (const entry of packages) visit({ entry, path: [] });
  return violations;
}
