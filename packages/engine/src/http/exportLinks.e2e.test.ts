import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { startedTestEngine } from "../testing/engineFixture.js";
import { rawRequest, withToken } from "../testing/rawRequest.js";

const listSchema = z.object({
  files: z.array(
    z.object({
      folder: z.enum(["exports", "renders"]),
      fileName: z.string(),
      bytes: z.number(),
    }),
  ),
});

const linkSchema = z.object({
  stream_url: z.string(),
  download_url: z.string(),
  expires_at: z.string(),
});

describe("video listing and ticketed download links", () => {
  it("lists exports and renders and serves Range streams and attachment downloads via tickets", async () => {
    const { engine, projectFolder } = await startedTestEngine();
    await mkdir(join(projectFolder, "exports"), { recursive: true });
    await mkdir(join(projectFolder, "renders"), { recursive: true });
    await writeFile(join(projectFolder, "exports", "film.mp4"), "0123456789");
    await writeFile(join(projectFolder, "renders", "cut.mp4"), "abcdefghij");

    const listed = await rawRequest({
      port: engine.port,
      path: "/api/exports",
      headers: withToken(engine),
    });
    expect(listed.status).toBe(200);
    const { files } = listSchema.parse(JSON.parse(listed.body));
    expect(files.map((file) => `${file.folder}/${file.fileName}`)).toEqual(
      expect.arrayContaining(["exports/film.mp4", "renders/cut.mp4"]),
    );

    const created = await rawRequest({
      port: engine.port,
      path: "/api/file-links",
      method: "POST",
      headers: withToken({
        token: engine.token,
        headers: { "content-type": "application/json" },
      }),
      body: JSON.stringify({ folder: "renders", file_name: "cut.mp4" }),
    });
    expect(created.status).toBe(200);
    const link = linkSchema.parse(JSON.parse(created.body));

    const ranged = await rawRequest({
      port: engine.port,
      path: link.stream_url,
      headers: { range: "bytes=2-5" },
    });
    expect(ranged.status).toBe(206);
    expect(ranged.body).toBe("cdef");
    expect(ranged.headers["accept-ranges"]).toBe("bytes");

    const downloaded = await rawRequest({
      port: engine.port,
      path: link.download_url,
    });
    expect(downloaded.status).toBe(200);
    expect(downloaded.body).toBe("abcdefghij");
    expect(downloaded.headers["content-disposition"]).toContain("attachment;");
    expect(downloaded.headers["content-disposition"]).toContain(
      'filename="cut.mp4"',
    );

    const rejected = await rawRequest({
      port: engine.port,
      path: "/api/renders/cut.mp4?ticket=bad-ticket",
    });
    expect(rejected.status).toBe(401);
  });
});
