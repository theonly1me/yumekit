import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { startHarness, type Harness } from "../../testing/harnessFixture.js";

const runFile = promisify(execFile);

const kitebirdOrigin = {
  service: "Epidemic Sound",
  item_id: "kitebird-track-1",
  title: "Kitebird Morning",
  creators: ["Ledgerline"],
  part: "60 second edit",
  license: "Covered by the subscription of the person",
};

async function downloadedTrack(harness: Harness): Promise<string> {
  const source = join(harness.folder, "..", "kitebird-morning.mp3");
  await runFile("ffmpeg", [
    ...["-v", "error", "-y", "-f", "lavfi"],
    ...["-i", "sine=frequency=220:duration=2", source],
  ]);
  return source;
}

async function importedTrack(origin: object) {
  const harness = await startHarness();
  const result = await harness.call({
    name: "import_asset",
    arguments: {
      asset_id: "kitebird",
      kind: "audio",
      source_path: await downloadedTrack(harness),
      original_name: "Kitebird Morning",
      origin,
    },
  });
  return { harness, result };
}

describe("import_asset with the origin of a downloaded track", () => {
  it("shows the service, the item id, and the part in list_assets and get_work", async () => {
    const { harness, result } = await importedTrack(kitebirdOrigin);
    expect(result.isError).toBe(false);

    const listed = await harness.call({ name: "list_assets", arguments: {} });
    expect(JSON.stringify(listed.data)).toContain(
      JSON.stringify({
        kind: "import",
        original_name: "Kitebird Morning",
        origin: kitebirdOrigin,
      }),
    );
    const work = await harness.call({ name: "get_work", arguments: {} });
    expect(work.text).toContain(
      'from Epidemic Sound item kitebird-track-1, "Kitebird Morning", by Ledgerline, 60 second edit, license: Covered by the subscription of the person',
    );
  });

  it("keeps the original name as the item id of an origin with none", async () => {
    const { harness, result } = await importedTrack({
      service: "Epidemic Sound",
    });
    expect(result.isError).toBe(false);
    const listed = await harness.call({ name: "list_assets", arguments: {} });
    expect(JSON.stringify(listed.data)).toContain(
      JSON.stringify({
        service: "Epidemic Sound",
        item_id: "Kitebird Morning",
      }),
    );
  });

  it("refuses an origin with no service and adds no asset", async () => {
    const { harness, result } = await importedTrack({ title: "Kitebird" });
    expect(result.isError).toBe(true);
    expect(harness.store.read().assets).toEqual([]);
  });
});
