export const keyVariable = "EPIDEMIC_SOUND_MCP_KEY";
export const getKeyUrl = "https://www.epidemicsound.com/account/api-keys";

export const epidemicCatalog = {
  label: "Epidemic Sound",
  runs: "hosted",
  keys: [
    {
      variable: keyVariable,
      label: "Epidemic Sound MCP key",
      get_key_url: getKeyUrl,
      steps: [
        "Sign in to Epidemic Sound.",
        "Open Account, then API keys, and create an MCP Server API key.",
        "Copy the key and save it here, use an op:// 1Password reference, or configure custom-epidemic-sound in Cloudflare AI Gateway.",
      ],
    },
  ],
  models: [],
} as const;
