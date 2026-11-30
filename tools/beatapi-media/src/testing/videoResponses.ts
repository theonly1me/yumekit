const output = "https://media.beatapi.io/outputs/clouds.mp4";
const mp4Header = Buffer.from("000000106674797069736f6d00000000", "hex");

export const uploads = ["first.png", "last.png"].map(
  (name) => `https://media.beatapi.io/inputs/${name}`,
);

export function videoResponses(): (request: Request) => Promise<Response> {
  const images = [...uploads];
  return (request) => {
    if (request.url === output) return Promise.resolve(new Response(mp4Header));
    if (request.url.endsWith("/v1/files")) {
      return Promise.resolve(Response.json({ data: { url: images.shift() } }));
    }
    if (request.url.endsWith("/v1/videos/tasks")) {
      return Promise.resolve(
        Response.json(
          { data: { id: "task_sample", status: "queued" } },
          { status: 201 },
        ),
      );
    }
    if (request.url.endsWith("/v1/tasks/task_sample")) {
      return Promise.resolve(
        Response.json({
          data: {
            id: "task_sample",
            status: "succeeded",
            output: { media: [{ type: "video", url: output }] },
            usage: { credits_settled: 0.21 },
          },
        }),
      );
    }
    return Promise.resolve(new Response(null, { status: 404 }));
  };
}
