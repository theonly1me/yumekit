import { fileURLToPath } from "node:url";
import { buildSkills } from "./buildSkills.ts";

await buildSkills(fileURLToPath(new URL("../..", import.meta.url)));
