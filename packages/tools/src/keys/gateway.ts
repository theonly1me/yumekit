import {
  gatewayRoute,
  gatewaySetting,
  gatewayUrl,
} from "@yumekit/media-access";
import { z } from "zod";
import { readKeyFile, type KeyValues } from "./keyFile.js";

const gatewaySchema = z.object({
  endpoint: z.string(),
  token: z
    .string()
    .trim()
    .min(1)
    .regex(/^[^\r\n]+$/),
});

export function readGateway(values: KeyValues) {
  const stored = values[gatewaySetting];
  if (stored === undefined) return { kind: "direct" } as const;
  try {
    const data: unknown = JSON.parse(stored);
    const parsed = gatewaySchema.safeParse(data);
    if (parsed.success) {
      const url = gatewayUrl(parsed.data.endpoint);
      if (url)
        return { kind: "gateway", url, token: parsed.data.token } as const;
    }
  } catch {
    return { kind: "invalid" } as const;
  }
  return { kind: "invalid" } as const;
}

export function usesGateway(options: {
  gateway: ReturnType<typeof readGateway>;
  variable: string;
}) {
  return (
    options.gateway.kind === "gateway" &&
    ((options.variable === "CLOUDFLARE_ACCOUNT_ID" &&
      options.gateway.url.hostname === "gateway.ai.cloudflare.com") ||
      gatewayRoute({ url: options.gateway.url, variable: options.variable }) !==
        undefined)
  );
}

export async function gatewayStatus() {
  const file = await readKeyFile();
  if (!file.ok) return { kind: "invalid" } as const;
  const gateway = readGateway(file.value);
  return gateway.kind === "gateway"
    ? ({ kind: "gateway", endpoint: gateway.url.href } as const)
    : gateway;
}
