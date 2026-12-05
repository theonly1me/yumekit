import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startHarness, type Harness } from "../../testing/harnessFixture.js";

const runFile = promisify(execFile);

function commonsAnswer(options: { license: string; code: string }) {
  return {
    query: {
      pages: {
        "7": {
          title: "File:Kitebird over the bay.jpg",
          index: 1,
          imageinfo: [
            {
              url: "https://upload.example.org/kitebird.jpg",
              descriptionurl:
                "https://commons.wikimedia.org/wiki/File:Kitebird_over_the_bay.jpg",
              width: 3000,
              height: 2000,
              mime: "image/jpeg",
              thumburl: "https://upload.example.org/thumb/1600px-kitebird.jpg",
              extmetadata: {
                LicenseShortName: { value: options.license },
                License: { value: options.code },
                Artist: {
                  value: '<a href="/wiki/Ledgerline">Ann Ledgerline</a>',
                },
                ObjectName: { value: "Kitebird over the bay" },
              },
            },
          ],
        },
      },
    },
  };
}

async function stubCommons(options: {
  harness: Harness;
  license: string;
  code: string;
}) {
  const picture = join(options.harness.folder, "..", "kitebird.jpg");
  await runFile("ffmpeg", [
    "-v",
    "error",
    "-y",
    "-f",
    "lavfi",
    "-i",
    "color=c=teal:s=320x200",
    "-frames:v",
    "1",
    picture,
  ]);
  const bytes = await readFile(picture);
  const requests: string[] = [];
  vi.stubGlobal("fetch", (address: URL | string) => {
    requests.push(String(address));
    return Promise.resolve(
      String(address).includes("api.php")
        ? Response.json(commonsAnswer(options))
        : new Response(bytes),
    );
  });
  return requests;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("find_public_media and import_public_media", () => {
  it("imports a public domain picture with its author, license, and page in the origin", async () => {
    const harness = await startHarness();
    const requests = await stubCommons({
      harness,
      license: "Public domain",
      code: "pd",
    });

    const found = await harness.call({
      name: "find_public_media",
      arguments: { query: "kitebird" },
    });
    const imported = await harness.call({
      name: "import_public_media",
      arguments: {
        file_title: "File:Kitebird over the bay.jpg",
        asset_id: "bay",
      },
    });

    expect(found.data["files"]).toEqual([
      expect.objectContaining({
        author: "Ann Ledgerline",
        license: "Public domain",
      }),
    ]);
    expect(imported.isError).toBe(false);
    expect(requests.at(-1)).toBe(
      "https://upload.example.org/thumb/1600px-kitebird.jpg",
    );
    const asset = harness.store.read().assets.find((each) => each.id === "bay");
    expect(asset?.source).toEqual({
      kind: "import",
      originalName: "Kitebird over the bay",
      origin: {
        service: "Wikimedia Commons",
        itemId: "File:Kitebird over the bay.jpg",
        title: "Kitebird over the bay",
        creators: ["Ann Ledgerline"],
        license: "Public domain",
        sourceUrl:
          "https://commons.wikimedia.org/wiki/File:Kitebird_over_the_bay.jpg",
      },
    });
    expect(asset?.widthPixels).toBe(320);
  });

  it("leaves out and refuses a picture under a license with conditions", async () => {
    const harness = await startHarness();
    await stubCommons({
      harness,
      license: "CC BY-SA 4.0",
      code: "cc-by-sa-4.0",
    });

    const found = await harness.call({
      name: "find_public_media",
      arguments: { query: "kitebird" },
    });
    const imported = await harness.call({
      name: "import_public_media",
      arguments: {
        file_title: "File:Kitebird over the bay.jpg",
        asset_id: "bay",
      },
    });

    expect(found.data).toMatchObject({ files: [], left_out_for_license: 1 });
    expect(imported.isError).toBe(true);
    expect(imported.text).toContain("license-not-free");
    expect(harness.store.read().assets.some((each) => each.id === "bay")).toBe(
      false,
    );
  });
});
