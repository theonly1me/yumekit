import { describe, expect, it } from "vitest";
import { startHarness } from "../testing/harnessFixture.js";
import { workCharacterLimit } from "./workText/index.js";

const sceneCode = (options: { name: string; padding: number }) =>
  `export const ${options.name} = "${"x".repeat(options.padding)}";\nimport { defineReactScene } from "@yumekit/scene";\nexport default defineReactScene(() => <p>{${options.name}.length}</p>);\n`;

const sharedCode = (name: string) =>
  `export const ${name} = "${"y".repeat(20_000)}";\n`;

describe("get_work with scene_ids", () => {
  it("gives the code of the named scenes when the shared code fills the size limit", async () => {
    const harness = await startHarness();
    const put = await harness.call({
      name: "put_work",
      arguments: {
        shared_code: ["one", "two", "three"].map((name) => ({
          name,
          code: sharedCode(`${name}Text`),
        })),
        scenes: [
          {
            scene_id: "hook",
            title: "Hook",
            code: sceneCode({ name: "hookWords", padding: 4_000 }),
          },
          {
            scene_id: "proof",
            title: "Proof",
            code: sceneCode({ name: "proofWords", padding: 4_000 }),
          },
        ],
      },
    });

    const named = await harness.call({
      name: "get_work",
      arguments: { part: "code", scene_ids: ["proof"] },
    });
    const shared = await harness.call({
      name: "get_work",
      arguments: { part: "code", scene_ids: [], shared_names: ["three"] },
    });

    expect(put.isError).toBe(false);
    expect(named.text).toContain("proofWords.length");
    expect(named.text).not.toContain("hookWords");
    expect(named.data["left_out"]).toEqual([]);
    expect(named.text).toContain("export const twoText");
    expect(named.text).not.toContain("export const threeText");
    expect(named.text).toContain(
      'The shared code of these modules is left out for the size limit: three. Call get_work with part "code", scene_ids [], and shared_names ["three"].',
    );
    expect(Number(named.data["characters"])).toBeLessThan(workCharacterLimit);
    expect(shared.text).toContain("export const threeText");
    expect(shared.text).not.toContain("export const oneText");
  });

  it("gives one named scene in full even when it alone passes the size limit", async () => {
    const harness = await startHarness();
    await harness.call({
      name: "put_work",
      arguments: {
        scenes: [
          {
            scene_id: "long",
            title: "Long",
            code: sceneCode({ name: "longWords", padding: 70_000 }),
          },
          {
            scene_id: "short",
            title: "Short",
            code: sceneCode({ name: "shortWords", padding: 10 }),
          },
        ],
      },
    });

    const named = await harness.call({
      name: "get_work",
      arguments: { part: "code", scene_ids: ["long", "short"] },
    });

    expect(named.text).toContain("longWords.length");
    expect(named.text).not.toContain("shortWords.length");
    expect(named.data["left_out"]).toEqual(["short"]);
    expect(named.text).toContain('scene_ids ["short"]');
  });
});
