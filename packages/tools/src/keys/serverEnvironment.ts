import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  gatewayEndpoint,
  gatewaySetting,
  gatewayToken,
} from "@yumekit/media-access";
import type { Outcome, ServerCommand } from "../types.js";
import { readGateway, usesGateway } from "./gateway.js";
import { readKeyFile, type KeyValues } from "./keyFile.js";

const run = promisify(execFile);
const reserved = new Set([gatewayEndpoint, gatewaySetting, gatewayToken]);

async function resolveSecret(
  setting: string,
): Promise<Outcome<string, string>> {
  if (!setting.startsWith("op://")) return { ok: true, value: setting };
  try {
    const { stdout } = await run("op", ["read", "--no-newline", setting], {
      timeout: 30_000,
      maxBuffer: 64_000,
      cwd: "/",
    });
    if (stdout && !/[\r\n]/.test(stdout)) return { ok: true, value: stdout };
  } catch {
    return {
      ok: false,
      failure:
        "Cannot read the 1Password field. Check the reference, install the op CLI, and unlock your vault.",
    };
  }
  return {
    ok: false,
    failure: "The 1Password field must contain a single nonempty line.",
  };
}

export async function serverEnvironment(options: {
  command: ServerCommand;
  resolveVault: boolean;
}): Promise<Outcome<KeyValues, string>> {
  const variables = options.command.passEnvironment ?? [];
  if (!variables.length) return { ok: true, value: {} };
  const read = await readKeyFile();
  if (!read.ok)
    return options.resolveVault
      ? {
          ok: false,
          failure:
            "Cannot read the user key file. Check its format and permissions.",
        }
      : { ok: true, value: {} };
  const file = read.value;
  const gateway = readGateway(file);
  const values: KeyValues = {};
  for (const variable of variables) {
    if (reserved.has(variable)) continue;
    if (gateway.kind === "invalid")
      return {
        ok: false,
        failure:
          "The saved media gateway is invalid. Set it again in Settings.",
      };
    const routed = usesGateway({ gateway, variable });
    const value = process.env[variable];
    const fromShell = value === "" ? undefined : value;
    const setting =
      routed && gateway.kind === "gateway"
        ? gateway.token
        : (fromShell ?? file[variable]);
    if (setting === undefined) continue;
    if (!routed && (fromShell || !setting.startsWith("op://"))) {
      values[variable] = setting;
      continue;
    }
    if (!options.resolveVault) continue;
    if (!options.command.externalKeyVariables?.includes(variable)) {
      return {
        ok: false,
        failure:
          "This media command cannot receive external credentials. Configure the command and its variables in your user media-tools.json.",
      };
    }
    const secret = await resolveSecret(setting);
    if (!secret.ok) return secret;
    if (routed && gateway.kind === "gateway") {
      values[gatewayEndpoint] = gateway.url.href;
      values[gatewayToken] = secret.value;
    } else {
      values[variable] = secret.value;
    }
  }
  return { ok: true, value: values };
}
