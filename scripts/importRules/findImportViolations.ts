import {
  readWorkspaceManifests,
  type WorkspaceManifest,
} from "../workspace/manifests.ts";
import {
  declarationError,
  manifestViolations,
  isExported,
} from "./manifestRules.ts";
import { reviewBoundaryError } from "./reviewBoundaries.ts";
import { readdir, readFile } from "node:fs/promises";
import { builtinModules } from "node:module";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import {
  browserPackages,
  permittedImports,
  tableRowOf,
} from "./dependencyTable.ts";
import { importsOfFile, type FoundImport } from "./importsOfFile.ts";

export interface ImportViolation {
  file: string;
  line: number;
  message: string;
}

const skippedFolders = new Set([
  "node_modules",
  "dist",
  ".tsbuild",
  "coverage",
]);
const codeFilePattern = /\.(?:[cm]?[jt]s|tsx|jsx)$/;

async function codeFilesOf(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) {
        return skippedFolders.has(entry.name) ? [] : codeFilesOf(path);
      }
      return codeFilePattern.test(entry.name) ? [path] : [];
    }),
  );
  return nested.flat();
}

function isNodeModule(importName: string): boolean {
  const [firstPart = ""] = importName.split("/");
  return importName.startsWith("node:") || builtinModules.includes(firstPart);
}

function violationOf(options: {
  found: FoundImport;
  file: string;
  folder: string;
  workspacePackage: WorkspaceManifest;
  byName: Map<string, WorkspaceManifest>;
}): string | undefined {
  const { found, file, folder, workspacePackage } = options;
  const { importName } = found;
  if (importName.startsWith(".") || isAbsolute(importName)) {
    const target = resolve(dirname(file), importName);
    return target.startsWith(folder + sep)
      ? reviewBoundaryError({
          file: relative(folder, file).split(sep).join("/"),
          target: relative(folder, target).split(sep).join("/"),
          packageName: workspacePackage.name,
        })
      : `imports "${importName}", a file path outside its package`;
  }
  if (
    importName === workspacePackage.name ||
    importName.startsWith(`${workspacePackage.name}/`)
  ) {
    return isExported({ manifest: workspacePackage, name: importName })
      ? undefined
      : `imports "${importName}", which has no public export`;
  }
  if (importName.startsWith("@yumekit/")) {
    const permission = (
      permittedImports[tableRowOf(workspacePackage.folder)] ?? []
    ).find((candidate) => candidate.importName === importName);
    if (permission === undefined) {
      return importName.split("/").length > 2
        ? `imports "${importName}", a file path inside another package`
        : `imports "${importName}", which the dependency table does not permit for ${tableRowOf(workspacePackage.folder)}`;
    }
    return permission.typesOnly === true && !found.typesOnly
      ? `imports values from "${importName}", but the dependency table permits only types`
      : declarationError({
          found,
          file: relative(folder, file).split(sep).join("/"),
          owner: workspacePackage,
          byName: options.byName,
        });
  }
  const isSourceFile = relative(folder, file).startsWith(`src${sep}`);
  return browserPackages.has(tableRowOf(workspacePackage.folder)) &&
    isSourceFile &&
    isNodeModule(importName)
    ? `imports the Node module "${importName}" into a browser package`
    : undefined;
}

export async function findImportViolations(
  root: string,
): Promise<ImportViolation[]> {
  const packages = await readWorkspaceManifests(root);
  const violations = manifestViolations(packages);
  const byName = new Map(packages.map((entry) => [entry.name, entry]));
  for (const workspacePackage of packages) {
    const folder = join(root, workspacePackage.folder);
    for (const file of await codeFilesOf(folder)) {
      const code = await readFile(file, "utf8");
      for (const found of importsOfFile({ fileName: file, code })) {
        const message = violationOf({
          found,
          file,
          folder,
          workspacePackage,
          byName,
        });
        if (message !== undefined) {
          violations.push({
            file: relative(root, file),
            line: found.line,
            message,
          });
        }
      }
    }
  }
  return violations;
}
