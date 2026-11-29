import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { expect, it, onTestFinished } from "vitest";
import { createSarvamMediaServer } from "./createSarvamMediaServer.ts";

const key = "sarvam-placeholder-key";
const hindiText = "नमस्ते दुनिया।";

function oneSecondOfAudio(): Buffer {
  const byteRate = 16_000;
  const bytes = Buffer.alloc(44 + byteRate);
  bytes.write("RIFF", 0);
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(8_000, 24);
  bytes.writeUInt32LE(byteRate, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(byteRate, 40);
  return bytes;
}

async function connect(options: {
  key?: string;
  respond: (request: Request) => Response;
}) {
  const requests: Request[] = [];
  const directory = await mkdtemp(join(tmpdir(), "yumekit-sarvam-test-"));
  const server = createSarvamMediaServer({
    environment: { SARVAM_API_KEY: options.key },
    sendRequest: (request) => {
      requests.push(request);
      return Promise.resolve(options.respond(request));
    },
  });
  const client = new Client({ name: "test", version: "0.0.0" });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  onTestFinished(async () => {
    await client.close();
    await server.close();
    await rm(directory, { recursive: true, force: true });
  });
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  return {
    directory,
    requests,
    call: async (name: string) =>
      CallToolResultSchema.parse(
        await client.callTool({ name, arguments: {} }),
      ),
    speak: async (input: Record<string, unknown> = {}) =>
      CallToolResultSchema.parse(
        await client.callTool({
          name: "generate_speech",
          arguments: {
            text: hindiText,
            output_directory: directory,
            file_stem: "voice",
            ...input,
          },
        }),
      ),
  };
}

it("lists both Bulbul models without a key and refuses to make audio", async () => {
  const media = await connect({ respond: () => Response.error() });

  expect(
    (await media.call("describe_media_server")).structuredContent,
  ).toMatchObject({
    keys: [{ variable: "SARVAM_API_KEY" }],
    models: [
      { capability: "speech", id: "bulbul:v4-flash", is_default: true },
      { capability: "speech", id: "bulbul:v3", is_default: false },
    ],
  });
  const result = await media.speak();
  expect(result.isError).toBe(true);
  expect(JSON.stringify(result)).toContain("SARVAM_API_KEY");
  expect(media.requests).toHaveLength(0);
  expect(await readdir(media.directory)).toEqual([]);
});

it("sends Hindi text, speaker, and pace to Bulbul and writes a playable WAV", async () => {
  const wav = oneSecondOfAudio();
  const media = await connect({
    key,
    respond: () => Response.json({ audios: [wav.toString("base64")] }),
  });

  const result = await media.speak({
    language_code: "hi-IN",
    voice: "shubh_hi_stories_mixed",
    speed: 1.2,
  });

  expect(media.requests).toHaveLength(1);
  const [request] = media.requests;
  expect(request?.url).toBe("https://api.sarvam.ai/text-to-speech");
  expect(request?.method).toBe("POST");
  expect(request?.headers.get("api-subscription-key")).toBe(key);
  expect(await request?.json()).toEqual({
    text: hindiText,
    language_code: "hi-IN",
    model: "bulbul:v4-flash",
    speaker: "shubh_hi_stories_mixed",
    pace: 1.2,
    output_audio_codec: "wav",
  });
  const path = join(media.directory, "voice.wav");
  expect(result.structuredContent).toMatchObject({
    files: [{ path, kind: "audio", duration_seconds: 1 }],
    cost_is_estimate: true,
  });
  expect(result.structuredContent?.["cost_usd"]).toBeCloseTo(0.000149, 6);
  expect(await readFile(path)).toEqual(wav);
});

it("rejects a voice for the wrong model and text past the Sarvam limit before sending a request", async () => {
  const media = await connect({ key, respond: () => Response.error() });

  expect(
    (await media.speak({ model: "bulbul:v3", voice: "shubh_hi_stories_mixed" }))
      .isError,
  ).toBe(true);
  const tooLong = await media.speak({ text: "अ".repeat(2501) });
  expect(tooLong.isError).toBe(true);
  expect(JSON.stringify(tooLong)).toContain("2,500 characters");
  expect(media.requests).toHaveLength(0);
});

it("checks a rejected key with a free model list request and keeps the key out of the result", async () => {
  const media = await connect({
    key,
    respond: () => Response.json({ error: { message: key } }, { status: 403 }),
  });

  const result = await media.call("check_key");

  expect(result.structuredContent).toMatchObject({ valid: false });
  expect(JSON.stringify(result)).not.toContain(key);
  expect(media.requests).toHaveLength(1);
  const [request] = media.requests;
  expect(request?.method).toBe("GET");
  expect(request?.url).toBe("https://api.sarvam.ai/v2/models");
  expect(request?.headers.get("api-subscription-key")).toBe(key);
});

it("reports exhausted credits without copying provider error text", async () => {
  const media = await connect({
    key,
    respond: () => Response.json({ error: { message: key } }, { status: 402 }),
  });

  const result = await media.speak();

  expect(result.isError).toBe(true);
  expect(result._meta).toMatchObject({
    "yumekit/failure": "usage-limit-reached",
  });
  expect(JSON.stringify(result)).not.toContain(key);
  expect(await readdir(media.directory)).toEqual([]);
});

it("refuses an invalid WAV and leaves no file", async () => {
  const media = await connect({
    key,
    respond: () => Response.json({ audios: ["dGV4dA=="] }),
  });

  const result = await media.speak();

  expect(result.isError).toBe(true);
  expect(JSON.stringify(result)).toContain("invalid WAV");
  expect(await readdir(media.directory)).toEqual([]);
});
