import {
  serverName,
  type HttpMcpServer,
  type ModelChoice,
  type RunAccess,
  type ServerCommand,
} from "../brainTypes.js";
import { claudeAccessArgumentsOf } from "./claudeAccess.js";

export function mcpConfigurationOf(options: {
  serverCommand: ServerCommand;
  extraMcpServers?: Record<string, HttpMcpServer> | undefined;
}): {
  mcpServers: Record<
    string,
    { type: "stdio"; command: string; args: string[] } | HttpMcpServer
  >;
} {
  return {
    mcpServers: {
      [serverName]: {
        type: "stdio",
        command: options.serverCommand.command,
        args: options.serverCommand.args,
      },
      ...(options.extraMcpServers ?? {}),
    },
  };
}

export function claudeArgumentsOf(options: {
  request: string;
  sessionId: string | undefined;
  instructionsFile: string;
  serverCommand: ServerCommand;
  mcpConfigFile?: string | undefined;
  extraServerNames?: readonly string[];
  choice: ModelChoice | undefined;
  access: RunAccess | undefined;
}): string[] {
  const { model, effort } = options.choice ?? {};
  const mcpConfigArgument =
    options.mcpConfigFile ??
    JSON.stringify(
      mcpConfigurationOf({ serverCommand: options.serverCommand }),
    );
  return [
    "-p",
    ...["--output-format", "stream-json"],
    "--verbose",
    "--include-partial-messages",
    ...["--mcp-config", mcpConfigArgument],
    ...claudeAccessArgumentsOf({
      access: options.access,
      ...(options.extraServerNames === undefined
        ? {}
        : { extraServerNames: options.extraServerNames }),
    }),
    ...["--append-system-prompt-file", options.instructionsFile],
    ...(model === undefined ? [] : ["--model", model]),
    ...(effort === undefined ? [] : ["--effort", effort]),
    ...(options.sessionId === undefined ? [] : ["--resume", options.sessionId]),
    "--",
    options.request,
  ];
}
