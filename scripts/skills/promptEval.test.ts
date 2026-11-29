import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { collectSkills } from "./collectSkills.ts";
import { scorePersonPrompt } from "./scorePersonPrompt.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));

const readyPrompt = [
  "Exactly one person with exactly two arms, two hands, and two legs.",
  "The left hand holds the phone the whole time.",
  "The right arm swings empty at the side.",
  "Nothing passes through the desk, the walls, or the floor.",
].join(" ");

describe("person prompt evals", () => {
  it("rejects arms that swing while a hand holds, with no hand named", () => {
    expect(
      scorePersonPrompt(
        "The arms swing gently, and the phone stays in her hand.",
      ),
    ).toEqual({ kind: "contradicts" });
  });

  it("rejects a person prompt that never states the limb count", () => {
    expect(
      scorePersonPrompt(
        "She walks away holding a phone in one hand. Five-finger hands.",
      ),
    ).toEqual({ kind: "incomplete", missing: "limbs" });
  });

  it("rejects a counted body that holds something in an unnamed hand", () => {
    expect(
      scorePersonPrompt(
        "Exactly one person with exactly two arms and exactly two hands, holding a phone.",
      ),
    ).toEqual({ kind: "incomplete", missing: "hand-role" });
  });

  it("accepts a limb count with a named holding hand and an empty arm", () => {
    expect(scorePersonPrompt(readyPrompt)).toEqual({ kind: "ready" });
  });

  it("accepts a close view that says only one hand is in frame", () => {
    expect(
      scorePersonPrompt(
        "Only one hand is in frame. That hand holds the phone.",
      ),
    ).toEqual({ kind: "ready" });
  });

  it("leaves a prompt with no body unscored", () => {
    expect(scorePersonPrompt("A lake at dawn, the water still.")).toEqual({
      kind: "not-a-person",
    });
  });
});

describe("bodies and contacts delivery", () => {
  it("gives the prompt passage to the lead and the guide, and the review passage to the critic", async () => {
    const delivered = await collectSkills(`${root}/skills`);

    expect(delivered.lead).toContain(
      "Exactly one person with exactly two arms, two hands, and two legs.",
    );
    expect(delivered.lead).toContain(
      "Never write that the arms swing, pump, or wave while a hand holds something.",
    );
    expect(delivered.guide).toContain("Nothing passes through the desk");
    expect(delivered.critic).toContain("Reads as running behind");
    expect(delivered.critic).toContain(
      "A cable that enters a desktop and shows again below it",
    );
    expect(delivered.helper).not.toContain(
      "Exactly one person with exactly two arms",
    );
    expect(delivered.mcp).not.toContain("Reads as running behind");
  });
});
