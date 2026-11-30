import { resolveSecret } from "./resolveSecret.js";
import {
  gatewayEndpoint,
  gatewaySetting,
  gatewayToken,
} from "@yumekit/media-access";
import type { Outcome, ServerCommand } from "../types.js";
import { readGateway, usesGateway } from "./gateway.js";
import { readKeyFile, type KeyValues } from "./keyFile.js";

const reserved = new Set([gatewayEndpoint, gatewaySetting, gatewayToken]);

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
    if (
      routed &&
      gateway.kind === "gateway" &&
      variable === "CLOUDFLARE_ACCOUNT_ID"
    ) {
      values[variable] = gateway.url.pathname.split("/")[2] ?? "";
      continue;
    }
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
