import { mediaAccess, type MediaAccess } from "@yumekit/media-access";
import { serverEnvironment } from "./serverEnvironment.js";

export async function resolveEpidemicSoundAccess(): Promise<
  MediaAccess | undefined
> {
  const variable = "EPIDEMIC_SOUND_MCP_KEY";
  const resolved = await serverEnvironment({
    command: {
      command: "epidemic-sound",
      args: [],
      passEnvironment: [variable],
      externalKeyVariables: [variable],
    },
    resolveVault: true,
  });
  if (!resolved.ok) return undefined;
  return mediaAccess({ environment: resolved.value, variable });
}
