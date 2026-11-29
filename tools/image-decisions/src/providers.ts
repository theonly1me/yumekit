import { z } from "zod";

export const providerName = z.enum(["openai", "jev", "clef"]);
export type Provider = z.infer<typeof providerName>;

function credential(options: {
  variable: string;
  label: string;
  url: string;
  step: string;
}) {
  return {
    variable: options.variable,
    label: options.label,
    get_key_url: options.url,
    steps: [options.step],
  };
}

const cloudflareUrl = "https://dash.cloudflare.com/";
export const providers = {
  openai: {
    label: "OpenAI Decisions",
    model: "gpt-6-luna",
    usdPerMillion: 0.1,
    keys: [
      credential({
        variable: "OPENAI_API_KEY",
        label: "OpenAI API key",
        url: "https://platform.openai.com/api-keys",
        step: "Create a key in the project that has Decisions access.",
      }),
    ],
  },
  jev: {
    label: "TypeSafe Jev",
    model: "jev-1.14.0",
    usdPerMillion: 0.042,
    keys: [
      credential({
        variable: "TYPESAFE_API_KEY",
        label: "TypeSafe API key",
        url: "https://console.typesafe.ai/",
        step: "Create an API key in the TypeSafe console.",
      }),
    ],
  },
  clef: {
    label: "Cloudflare Clef",
    model: "clef",
    usdPerMillion: 0.24,
    keys: [
      credential({
        variable: "CLOUDFLARE_API_TOKEN",
        label: "Workers AI token",
        url: cloudflareUrl,
        step: "Create an API token for Workers AI in your account.",
      }),
      credential({
        variable: "CLOUDFLARE_ACCOUNT_ID",
        label: "Cloudflare account ID",
        url: cloudflareUrl,
        step: "Copy the account ID for your Workers AI token.",
      }),
    ],
  },
};

export function descriptionOf(provider: Provider) {
  const { keys, label, model } = providers[provider];
  return {
    label,
    keys,
    runs: "hosted",
    models: [
      {
        id: model,
        label: model,
        capability: "review-image",
        is_default: true,
        prices: [],
        settings: [],
        read_on: "2026-11-30",
      },
    ],
  };
}
