import { isDeepStrictEqual } from "node:util";
import type { ConfiguredServer } from "../configuration.js";

export function authorizeExternalKeys(options: {
  server: ConfiguredServer;
  trusted: ConfiguredServer;
}): ConfiguredServer {
  const { server, trusted } = options;
  if (server.status !== "ready" || trusted.status !== "ready") return server;
  const allowed = trusted.command.passEnvironment ?? [];
  if (
    server.command.command !== trusted.command.command ||
    !isDeepStrictEqual(server.command.args, trusted.command.args) ||
    server.command.passEnvironment?.some((name) => !allowed.includes(name))
  )
    return server;
  return {
    ...server,
    command: { ...server.command, externalKeyVariables: allowed },
  };
}
