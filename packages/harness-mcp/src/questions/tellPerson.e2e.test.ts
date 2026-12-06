import { describe, expect, it } from "vitest";
import { startHarness } from "../testing/harnessFixture.js";

describe("tell_person", () => {
  it("tells the agent that nobody saw its words when no editor shows the work", async () => {
    const harness = await startHarness();

    const told = await harness.call({
      name: "tell_person",
      arguments: { text: "I am writing the script." },
    });

    expect(told.isError).toBe(false);
    expect(told.data["shown"]).toBe(false);
    expect(told.data["next"]).toContain("No editor shows your work now");
    expect(told.text).toContain("No editor shows your work now");
  });
});
