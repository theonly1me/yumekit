import { z } from "zod";
import { describe, expect, it } from "vitest";
import {
  account,
  connectDecisionServer,
} from "./testing/connectDecisionServer.ts";

const images = ["QUJD", "REVG"];
const input = { images, facts: "Mira wears a red coat." };

const finding = {
  category: "clothing",
  fault_probability: 0.9,
  confidence: 0.83,
};
const category = { type: "choice", choice: "clothing", confidence: 0.83 };
const usage = { input_tokens: 1500 };
const answers = { fault: { type: "noul", noul: 0.9 }, category };

describe("classifier providers", () => {
  it("sends both pictures and both questions to Decisions and matches answers by name", async () => {
    const requests: Request[] = [];
    const client = await connectDecisionServer({
      provider: "openai",
      respond: (request) => {
        requests.push(request);
        return Promise.resolve(
          Response.json({
            usage,
            answers: [
              { ...category, name: "category" },
              { type: "predicate", name: "fault", probability: 0.9 },
            ],
          }),
        );
      },
    });
    const result = await client.callTool({
      name: "classify_image",
      arguments: input,
    });
    const [request] = requests;
    expect(request?.url).toBe("https://api.openai.com/v1/decisions");
    expect(request?.headers.get("Authorization")).toBe("Bearer first");
    const sent: unknown = await request?.json();
    expect(JSON.stringify(sent)).toContain(input.facts);
    expect(sent).toMatchObject({
      model: "gpt-6-luna",
      input: [
        {
          role: "user",
          content: [
            { type: "input_text" },
            { image_url: "data:image/jpeg;base64,QUJD" },
            { image_url: "data:image/jpeg;base64,REVG" },
          ],
        },
      ],
      questions: [
        { name: "fault", type: "predicate" },
        {
          name: "category",
          type: "choice",
          choices: [
            "clean",
            "fingers",
            "clothing",
            "anatomy",
            "object-count",
            "other",
          ].map((value) => ({ value })),
        },
      ],
    });
    expect(result.structuredContent).toMatchObject({
      finding,
      cost_usd: 0.00015,
    });
  });
  it("binds Jev image placeholders to the target and reference in order", async () => {
    const requests: Request[] = [];
    const client = await connectDecisionServer({
      provider: "jev",
      respond: (request) => {
        requests.push(request);
        return Promise.resolve(Response.json({ usage, answers }));
      },
    });
    const result = await client.callTool({
      name: "classify_image",
      arguments: input,
    });
    const [request] = requests;
    expect(request?.url).toBe("https://api.typesafe.ai/v1/systemone");
    expect(request?.headers.get("TypeSafe-Danger-Zone-Images")).toBe("true");
    expect(request?.headers.get("Authorization")).toBe("Bearer second");
    const payload = z
      .object({
        model: z.string(),
        questions: z.unknown(),
        state: z.tuple([z.string(), z.string(), z.string()]),
        assets: z.record(z.string(), z.unknown()),
      })
      .parse(await request?.json());
    expect(payload).toMatchObject({
      model: "jev-1.14.0",
      questions: {
        category: {
          type: "choice",
          criteria: { other: "Another visible defect." },
        },
      },
    });
    const [, target, reference] = payload.state;
    expect(payload.assets[target]).toEqual({
      type: "image",
      format: "jpeg",
      data_base64: "QUJD",
    });
    expect(payload.assets[reference]).toMatchObject({ data_base64: "REVG" });
    expect(result.structuredContent).toMatchObject({ finding });
  });
  it("uses the Cloudflare account endpoint and reads the Workers AI envelope", async () => {
    const requests: Request[] = [];
    const client = await connectDecisionServer({
      provider: "clef",
      respond: (request) => {
        requests.push(request);
        return Promise.resolve(
          Response.json({ success: true, result: { usage, answers } }),
        );
      },
    });
    const result = await client.callTool({
      name: "classify_image",
      arguments: input,
    });
    const [request] = requests;
    expect(request?.url).toBe(
      `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/@cf/cloudflare/clef`,
    );
    expect(request?.headers.get("Authorization")).toBe("Bearer third");
    expect(await request?.json()).toMatchObject({
      model: "clef",
      images: ["data:image/jpeg;base64,QUJD", "data:image/jpeg;base64,REVG"],
      questions: { fault: { type: "noul" }, category: { type: "choice" } },
    });
    expect(result.structuredContent).toMatchObject({
      finding,
      cost_usd: 0.00036,
    });
  });
  it("returns an unavailable finding for a refusal or invalid probability", async () => {
    for (const answer of [
      { type: "refusal", name: "category" },
      { ...category, name: "category", confidence: 3 },
    ]) {
      const client = await connectDecisionServer({
        provider: "openai",
        respond: () =>
          Promise.resolve(
            Response.json({
              usage,
              answers: [
                answer,
                { type: "predicate", name: "fault", probability: 0 },
              ],
            }),
          ),
      });
      expect(
        await client.callTool({ name: "classify_image", arguments: input }),
      ).toMatchObject({ isError: true });
    }
  });
});
