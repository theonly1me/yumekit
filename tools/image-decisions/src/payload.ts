import { mediaAccess } from "@yumekit/media-access";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { criteria, questions } from "./questions.ts";
import { providers, type Provider } from "./providers.ts";

export const inputSchema = {
  images: z
    .array(
      z
        .base64()
        .min(4)
        .max(4 * Math.ceil((4 * 1024 * 1024) / 3)),
    )
    .min(1)
    .max(2),
  facts: z.string().max(16000),
  model: z.string().optional(),
};
type Input = z.output<z.ZodObject<typeof inputSchema>>;

export function requestOf(options: {
  provider: Provider;
  input: Input;
  environment: NodeJS.ProcessEnv;
}): Request | string {
  const { provider, input, environment } = options;
  const { model } = providers[provider];
  if (input.model !== undefined && input.model !== model)
    return "Unknown decision model.";
  const variables = {
    openai: "OPENAI_API_KEY",
    jev: "TYPESAFE_API_KEY",
    clef: "CLOUDFLARE_API_TOKEN",
  } as const;
  const variable = variables[provider];
  const access = mediaAccess({ environment, variable });
  if (!access) return `Set ${variable} for this provider.`;
  const state = [
    "The first image is the target. Look only for visible faults in that image.",
    ...(input.images.length === 2
      ? ["The second image is the cast reference."]
      : []),
    input.facts,
  ].join("\n");
  const images = input.images.map((data) => "data:image/jpeg;base64," + data);
  const headers = new Headers({
    "Content-Type": "application/json",
    ...access.headers,
  });
  let url: string;
  let body: unknown;
  switch (provider) {
    case "openai":
      url = access.base + "/decisions";
      body = {
        model,
        input: [
          {
            role: "user",
            content: [
              { type: "input_text", text: state },
              ...images.map((image_url) => ({
                type: "input_image",
                image_url,
              })),
            ],
          },
        ],
        questions: [
          {
            name: "fault",
            type: "predicate",
            instructions: questions.fault.instructions,
          },
          {
            name: "category",
            type: "choice",
            instructions: questions.category.instructions,
            choices: Object.entries(criteria).map(([value, description]) => ({
              value,
              description,
            })),
          },
        ],
      };
      break;
    case "jev": {
      url = access.base + "/v1/systemone";
      headers.set("TypeSafe-Danger-Zone-Images", "true");
      const assets = input.images.map((data_base64) => ({
        id: randomUUID(),
        asset: { type: "image", format: "jpeg", data_base64 },
      }));
      body = {
        model,
        state: [state, ...assets.map((entry) => entry.id)],
        questions,
        assets: Object.fromEntries(
          assets.map((entry) => [entry.id, entry.asset]),
        ),
      };
      break;
    }
    case "clef": {
      const account = environment["CLOUDFLARE_ACCOUNT_ID"] ?? "";
      if (!/^[a-f0-9]{32}$/i.test(account))
        return "Set a valid Cloudflare account ID.";
      url =
        access.base +
        `/client/v4/accounts/${account}/ai/run/@cf/cloudflare/clef`;
      body = { model, state, images, questions };
      break;
    }
  }
  return new Request(url, {
    method: "POST",
    headers,
    redirect: "error",
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
}
