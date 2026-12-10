export const gatewaySetting = "YUMEKIT_MEDIA_GATEWAY";
export const gatewayEndpoint = "YUMEKIT_MEDIA_GATEWAY_ENDPOINT";
export const gatewayToken = "YUMEKIT_MEDIA_GATEWAY_TOKEN";

const providers = {
  GEMINI_API_KEY: {
    base: "https://generativelanguage.googleapis.com",
    route: "google-ai-studio",
    header: "x-goog-api-key",
  },
  XAI_API_KEY: {
    base: "https://api.x.ai/v1",
    route: "grok",
    header: "Authorization",
  },
  SAND_API_KEY: {
    base: "https://api.sand.ai",
    route: "custom-sand-api",
    header: "Authorization",
  },
  FAL_KEY: { base: "https://fal.run", route: "fal", header: "Authorization" },
  TYPESAFE_API_KEY: {
    base: "https://api.typesafe.ai",
    route: "custom-typesafe-api",
    header: "Authorization",
  },
  CLOUDFLARE_API_TOKEN: {
    base: "https://api.cloudflare.com",
    route: "custom-workers-ai",
    header: "Authorization",
  },
  OPENAI_API_KEY: {
    base: "https://api.openai.com/v1",
    route: "openai",
    header: "Authorization",
  },
  BEATAPI_API_KEY: {
    base: "https://api.beatapi.io",
    route: "custom-beat-api",
    header: "Authorization",
  },
  SARVAM_API_KEY: {
    base: "https://api.sarvam.ai",
    route: "custom-sarvam-api",
    header: "api-subscription-key",
  },
  ELEVENLABS_API_KEY: {
    base: "https://api.elevenlabs.io",
    route: "elevenlabs",
    header: "xi-api-key",
  },
  EPIDEMIC_SOUND_MCP_KEY: {
    base: "https://www.epidemicsound.com/a/mcp-service",
    route: "custom-epidemic-sound",
    header: "Authorization",
  },
} as const;

type Variable = keyof typeof providers;

function isVariable(variable: string): variable is Variable {
  return Object.hasOwn(providers, variable);
}

export function gatewayUrl(text: string): URL | undefined {
  const url = URL.parse(text);
  if (!url || url.username || url.password || url.search || url.hash)
    return undefined;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:"))
    return undefined;
  if (
    url.hostname === "gateway.ai.cloudflare.com" &&
    (url.port || !/^\/v1\/[a-f0-9]{32}\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname))
  )
    return undefined;
  return url;
}

export function gatewayRoute(options: {
  url: URL;
  variable: string;
}): string | undefined {
  if (!isVariable(options.variable)) return undefined;
  const root = options.url.href.replace(/\/+$/, "");
  if (options.url.hostname === "gateway.ai.cloudflare.com")
    return root + "/" + providers[options.variable].route;
  return options.variable === "OPENAI_API_KEY" ? root : undefined;
}

export interface MediaAccess {
  base: string;
  headers: Record<string, string>;
}

export function mediaAccess(options: {
  environment: NodeJS.ProcessEnv;
  variable: Variable;
}): MediaAccess | undefined {
  const { environment, variable } = options;
  const address = environment[gatewayEndpoint];
  const token = environment[gatewayToken];
  if (address !== undefined || token !== undefined) {
    const url = gatewayUrl(address ?? "");
    const base = url && gatewayRoute({ url, variable });
    if (!base || !token) return undefined;
    const header =
      url.hostname === "gateway.ai.cloudflare.com"
        ? "cf-aig-authorization"
        : "Authorization";
    return { base, headers: { [header]: "Bearer " + token } };
  }
  const key = environment[variable]?.trim();
  if (!key) return undefined;
  const { base, header } = providers[variable];
  return {
    base,
    headers: {
      [header]:
        variable === "FAL_KEY"
          ? "Key " + key
          : header === "Authorization"
            ? "Bearer " + key
            : key,
    },
  };
}

export function redactCredential(options: {
  message: string;
  access: MediaAccess;
  replacement: string;
}) {
  let message = options.message;
  for (const header of Object.values(options.access.headers)) {
    const secret = header.replace(/^(Bearer|Key) /, "");
    if (secret) message = message.replaceAll(secret, options.replacement);
  }
  return message;
}
