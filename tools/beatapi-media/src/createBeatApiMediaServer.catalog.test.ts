import { describe, expect, it } from "vitest";
import { z } from "zod";
import { connectTestServer, testKey } from "./testing/connectTestServer.ts";
import { providerDefaults } from "./testing/modelDefaults.ts";
import { videoResponses } from "./testing/videoResponses.ts";

const description = z.object({
  models: z.array(
    z.object({
      id: z.string(),
      capability: z.literal("video"),
      is_default: z.boolean(),
      accepts: z.array(z.string()),
      settings: z.array(
        z.object({
          name: z.string(),
          default: z.union([z.string(), z.number(), z.boolean()]).optional(),
        }),
      ),
      prices: z
        .array(
          z.object({
            unit: z.enum(["second", "call"]),
            usd: z.number().positive(),
            when: z.record(z.string(), z.string()),
          }),
        )
        .min(1),
    }),
  ),
});

describe("the BeatAPI video catalog", () => {
  it("lists all public video models with priced defaults and only their supported inputs", async () => {
    const server = await connectTestServer({ respond: videoResponses() });
    const described = await server.call({ name: "describe_media_server" });
    const { models } = description.parse(described.structuredContent);
    expect(models.map((model) => model.id).toSorted()).toEqual(
      Object.keys(providerDefaults).toSorted(),
    );
    expect(
      models.filter((model) => model.is_default).map((model) => model.id),
    ).toEqual(["seedance-2.5"]);

    for (const model of models) {
      const defaults = new Map(
        model.settings.map((setting) => [setting.name, setting.default]),
      );
      expect(
        model.prices.some((price) =>
          Object.entries(price.when).every(
            ([name, value]) => String(defaults.get(name)) === value,
          ),
        ),
      ).toBe(true);
    }

    const wan = models.find((model) => model.id === "wan-3.0");
    expect(wan?.accepts).toEqual(["first_frame", "last_frame"]);
    expect(wan?.settings.map((setting) => setting.name)).not.toContain(
      "with_audio",
    );
    expect(wan?.prices).toContainEqual({
      unit: "second",
      usd: 0.071,
      when: { resolution: "720p" },
    });

    const klingFlash = models.find((model) => model.id === "kling-v4-flash");
    expect(klingFlash?.accepts).toEqual(["first_frame", "reference_images"]);

    const veo = models.find((model) => model.id === "veo-3.1");
    expect(veo?.prices.filter((price) => price.unit === "call")).toHaveLength(
      9,
    );
    expect(veo?.prices).toContainEqual({
      unit: "call",
      usd: 0.25,
      when: { resolution: "1080p", quality: "lite" },
    });

    const h3 = models.find((model) => model.id === "minimax-h3");
    expect(h3?.prices).toContainEqual({
      unit: "second",
      usd: 0.03,
      when: { resolution: "768p" },
    });
    expect(h3?.prices).toContainEqual({
      unit: "second",
      usd: 0.06,
      when: { resolution: "768p", duration_seconds: "16" },
    });
    expect(server.requests).toHaveLength(0);
  });

  it.each(Object.entries(providerDefaults))(
    "submits %s with the documented request fields",
    async (...[model, expected]) => {
      const server = await connectTestServer({
        key: testKey,
        respond: videoResponses(),
      });
      const result = await server.generate({ model });

      expect(result.isError).toBeUndefined();
      expect(result.structuredContent?.["cost_usd"]).toBe(0.21);
      const create = server.requests.find((request) =>
        request.url.endsWith("/v1/videos/tasks"),
      );
      expect(create?.method).toBe("POST");
      expect(await create?.json()).toEqual({
        model,
        prompt: "White clouds drift past a hill.",
        ...expected,
      });
    },
  );
});
