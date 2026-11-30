import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { makePictures, putCastMember } from "../testing/castFixture.js";
import { startHarness } from "../testing/harnessFixture.js";

const service = {
  command: process.execPath,
  args: [
    fileURLToPath(
      new URL("../testing/decisionMediaServer.ts", import.meta.url),
    ),
  ],
};
async function review(mode: "enabled" | "disabled" | "limit") {
  const found: string[] = [];
  const harness = await startHarness({
    mediaToolsFile: {
      mcpServers: { decisions: service },
      limits: mode === "limit" ? { spendingUsd: 0 } : {},
      defaults: mode !== "disabled" ? { "review-image": "decisions" } : {},
    },
    critic: {
      inspect: async ({ call, meta }) => {
        for (const asset_id of ["outside", "target"]) {
          const answer = await call({
            name: "classify_review_image",
            arguments: { asset_id },
            _meta: meta,
          });
          found.push(answer.text);
        }
      },
    },
  });
  await makePictures({ harness, assetIds: ["outside", "target", "reference"] });
  await putCastMember({
    harness,
    castId: "hero",
    description: "A person in a green shirt",
    pictureIds: ["target", "reference"],
  });
  const result = await harness.call({
    name: "review_sheet",
    arguments: { cast_id: "hero" },
  });
  return {
    result,
    found,
    brief: harness.criticLog.briefs[0],
    requests: harness.runRequests.filter(
      (request) => request.capability === "review-image",
    ),
  };
}
describe("classify_review_image", () => {
  it("sends only review pictures and cast facts to the chosen provider and leaves the verdict with the critic", async () => {
    const { result, found, requests, brief } = await review("enabled");
    expect(brief).toContain(
      "Picture classification targets: target, reference.",
    );
    expect(found[0]).toContain("not-in-review");
    expect(found[1]).toContain('"fault_probability":0.87');
    expect(found[1]).toContain('"category":"clothing"');
    expect(found[1]).toContain('"reference_asset_id":"reference"');
    expect(requests).toHaveLength(1);
    expect(result.data).toMatchObject({ verdict: "pass" });
  });
  it("uses visual review alone until the person selects a provider", async () => {
    const { result, found, requests, brief } = await review("disabled");
    expect(brief).not.toContain("Picture classification targets:");
    expect(found[1]).toContain("classification-off");
    expect(requests).toHaveLength(0);
    expect(result.data).toMatchObject({ verdict: "pass" });
  });
  it("completes visual review when the project spending limit prevents classification", async () => {
    const { result, found } = await review("limit");
    expect(found[1]).toContain("spending-limit-reached");
    expect(result.data).toMatchObject({ verdict: "pass" });
  });
});
