import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { connectTestServer, testKey } from "./testing/connectTestServer.ts";

const gateway =
  "https://gateway.ai.cloudflare.com/v1/0123456789abcdef0123456789abcdef/studio";
const api = "https://api.beatapi.io";
const fileBase = "https://media.beatapi.io";
const output = `${fileBase}/outputs/clouds.mp4?signature=fixture`;
const mp4Header = Buffer.from("000000106674797069736f6d00000000", "hex");
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXuUAAAAASUVORK5CYII=",
  "base64",
);

describe("BeatAPI video tasks", () => {
  it.each([
    {
      model: "magi-2",
      mediaField: "images",
      usesFrames: true,
      resolution: "1080p",
      shape: {},
    },
    {
      model: "seedance-2.5",
      mediaField: "reference_images",
      usesFrames: false,
      resolution: "480p",
      shape: { aspect_ratio: "9:16" },
    },
  ])("uploads pictures and waits for the MP4 from $model", async (test) => {
    const routed = test.usesFrames;
    const endpoint = routed ? gateway + "/custom-beat-api" : api;
    const uploads: string[] = [];
    let polls = 0;
    const server = await connectTestServer({
      key: testKey,
      environment: routed
        ? {
            YUMEKIT_MEDIA_GATEWAY_ENDPOINT: gateway,
            YUMEKIT_MEDIA_GATEWAY_TOKEN: "test-gateway-token",
          }
        : {},
      respond: async (request) => {
        if (request.url === output) return new Response(mp4Header);
        if (request.url === `${endpoint}/v1/files`) {
          uploads.push(
            Buffer.from(await request.arrayBuffer()).toString("latin1"),
          );
          return Response.json({
            data: { url: `${fileBase}/inputs/${String(uploads.length)}.png` },
          });
        }
        if (request.url === `${endpoint}/v1/videos/tasks`) {
          return Response.json(
            {
              data: {
                id: "task_clouds",
                status: "queued",
                poll_after_seconds: 4,
              },
            },
            { status: 201 },
          );
        }
        expect(request.url).toBe(`${endpoint}/v1/tasks/task_clouds`);
        polls += 1;
        if (polls === 1) return Response.json({}, { status: 503 });
        if (polls === 2) {
          return Response.json({
            data: {
              id: "task_clouds",
              status: "processing",
              poll_after_seconds: 7,
            },
          });
        }
        return Response.json({
          data: {
            id: "task_clouds",
            status: "succeeded",
            output: { media: [{ type: "video", url: output }] },
            usage: { credits_charged: 0.5, credits_settled: 0.44 },
          },
        });
      },
    });
    const pictures = [
      join(server.folder, "start.png"),
      join(server.folder, "end.png"),
    ];
    await Promise.all(pictures.map((path) => writeFile(path, png)));
    const [first, last] = pictures;
    const media = test.usesFrames
      ? { first_frame_path: first, last_frame_path: last }
      : { reference_image_paths: pictures };
    const result = await server.generate({
      model: test.model,
      resolution: test.resolution,
      duration_seconds: 4,
      width_pixels: 1080,
      height_pixels: 1920,
      with_audio: false,
      ...media,
    });

    expect(uploads).toHaveLength(pictures.length);
    for (const upload of uploads) {
      expect(upload).toContain('name="file"; filename="image.png"\r\n');
      expect(upload).toContain(
        `Content-Type: image/png\r\n\r\n${png.toString("latin1")}\r\n--`,
      );
    }

    const creates = server.requests.filter(
      (request) => request.url === `${endpoint}/v1/videos/tasks`,
    );
    expect(creates).toHaveLength(1);
    const [created] = creates;
    expect(created?.headers.get("idempotency-key")).toMatch(/^[a-f0-9-]{36}$/);
    expect(await created?.json()).toEqual({
      model: test.model,
      prompt: "White clouds drift past a hill.",
      duration: 4,
      resolution: test.resolution,
      generate_audio: false,
      ...test.shape,
      [test.mediaField]: [
        `${fileBase}/inputs/1.png`,
        `${fileBase}/inputs/2.png`,
      ],
    });
    expect(server.waits).toEqual([4, 4, 7]);
    expect(
      server.requests.map((request) => request.headers.get("authorization")),
    ).toEqual([
      ...Array.from({ length: 6 }, () => (routed ? null : `Bearer ${testKey}`)),
      null,
    ]);
    expect(
      server.requests.map((request) =>
        request.headers.get("cf-aig-authorization"),
      ),
    ).toEqual([
      ...Array.from({ length: 6 }, () =>
        routed ? "Bearer test-gateway-token" : null,
      ),
      null,
    ]);
    expect(server.requests.at(-1)?.redirect).toBe("error");
    const path = join(server.folder, "clouds.mp4");
    expect(result.structuredContent).toEqual({
      files: [{ path, kind: "video" }],
      cost_usd: 0.44,
      cost_is_estimate: false,
    });
    expect(await readFile(path)).toEqual(mp4Header);
  });

  it("refuses mixed frames and references before an upload or a charge", async () => {
    const server = await connectTestServer({
      key: testKey,
      respond: () => Promise.reject(new Error("Unexpected request")),
    });
    const result = await server.generate({
      first_frame_path: "start.png",
      reference_image_paths: ["style.png"],
    });
    expect(result.isError).toBe(true);
    expect(result.content).toEqual([
      {
        type: "text",
        text: "Choose frame pictures or reference pictures for one BeatAPI clip.",
      },
    ]);
    expect(server.requests).toHaveLength(0);
  });

  it.each([
    { status: 402, kind: "usage-limit-reached" },
    { status: 429, kind: "service-quota" },
  ])("reports HTTP $status without repeating a submission", async (test) => {
    const server = await connectTestServer({
      key: testKey,
      respond: () =>
        Promise.resolve(Response.json({}, { status: test.status })),
    });
    const result = await server.generate();
    expect(result.isError).toBe(true);
    expect(result._meta).toEqual({ "yumekit/failure": test.kind });
    expect(server.requests.map((request) => request.url)).toEqual([
      `${api}/v1/videos/tasks`,
    ]);
  });
});
