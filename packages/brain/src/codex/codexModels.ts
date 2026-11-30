import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { agentModelOptions, type ModelOptions } from "../modelOptions.js";
import { findProgram, readCommand } from "../program/findProgram.js";
import { jsonLineOf } from "../program/jsonLine.js";

const catalogSchema = z.object({ models: z.array(z.unknown()) });
const modelSchema = z.object({
  slug: z.string().min(1),
  visibility: z.literal("list"),
  supported_reasoning_levels: z
    .array(z.object({ effort: z.string().min(1) }))
    .optional(),
});

function optionsOf(text: string): ModelOptions | undefined {
  const catalog = catalogSchema.safeParse(jsonLineOf(text));
  if (!catalog.success) return undefined;
  const models = catalog.data.models.flatMap((item) => {
    const parsed = modelSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
  if (models.length === 0) return undefined;
  const modelEfforts: Record<string, string[]> = Object.fromEntries(
    models.flatMap((model) =>
      model.supported_reasoning_levels === undefined
        ? []
        : [
            [
              model.slug,
              model.supported_reasoning_levels.map((level) => level.effort),
            ],
          ],
    ),
  );
  return {
    models: models.map((model) => model.slug),
    efforts: [
      ...new Set([
        ...agentModelOptions.codex.efforts,
        ...Object.values(modelEfforts).flat(),
      ]),
    ],
    modelEfforts,
  };
}

export async function codexModelOptions(
  program: string | undefined,
): Promise<ModelOptions> {
  const configuredHome = process.env["CODEX_HOME"];
  const home =
    configuredHome === undefined || configuredHome.length === 0
      ? join(homedir(), ".codex")
      : configuredHome;
  const cache = await readFile(join(home, "models_cache.json"), "utf8").catch(
    () => "",
  );
  const cached = optionsOf(cache);
  if (cached !== undefined) return cached;
  const programPath =
    program ??
    (await findProgram({
      program: "codex",
      searchPath: process.env["PATH"] ?? "",
    }));
  if (programPath === undefined) return agentModelOptions.codex;
  const result = await readCommand({
    programPath,
    arguments: ["debug", "models", "--bundled"],
  });
  return result.exitCode === 0
    ? (optionsOf(result.stdout) ?? agentModelOptions.codex)
    : agentModelOptions.codex;
}
