import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { collectSkills } from "./collectSkills.ts";
import { scorePersonPrompt } from "./scorePersonPrompt.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));

function passage(name: string): Promise<string> {
  return readFile(
    join(root, "skills/bodies-and-contacts/references", name),
    "utf8",
  ).then((text) => text.replace(/\n$/, ""));
}

describe("person prompt evals", () => {
  it("rejects arms that swing while a hand holds, with no hand named", () => {
    expect(
      scorePersonPrompt(
        "The arms swing gently, and the phone stays in her hand.",
      ),
    ).toEqual({ kind: "contradicts" });
  });

  it("rejects both arms swinging even when each side is named", () => {
    expect(
      scorePersonPrompt(
        "Exactly two arms and exactly two hands. The arms swing. The left hand holds the phone. The right arm is at her side.",
      ),
    ).toEqual({ kind: "contradicts" });
  });

  it("rejects a hand that both holds and swings", () => {
    expect(
      scorePersonPrompt(
        "Exactly two arms and exactly two hands. The left hand holds the phone and the left arm swings.",
      ),
    ).toEqual({ kind: "contradicts" });
    expect(
      scorePersonPrompt(
        "Exactly two arms and exactly two hands. The right hand holds the phone and the right arm swings.",
      ),
    ).toEqual({ kind: "contradicts" });
  });

  it("rejects an explicit third hand even when another count is exact", () => {
    expect(
      scorePersonPrompt("Exactly two legs. Three hands reach for the phone."),
    ).toEqual({ kind: "contradicts" });
  });

  it("does not treat the person count as a limb count", () => {
    expect(
      scorePersonPrompt("Exactly one person walks into the room."),
    ).toEqual({ kind: "incomplete", missing: "limbs" });
  });

  it("allows four hands when the shot has two people", () => {
    expect(
      scorePersonPrompt(
        "Exactly two people, each with exactly two hands. Four hands rest on the table.",
      ),
    ).toEqual({ kind: "ready" });
  });

  it("accepts carries as the action of a named hand", () => {
    expect(
      scorePersonPrompt(
        "Exactly one person with exactly two arms, two hands, and two legs. Her right hand carries the phone. Her left arm swings empty.",
      ),
    ).toEqual({ kind: "ready" });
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

  it("accepts either hand holding while the other arm swings empty", () => {
    expect(
      scorePersonPrompt(
        "Exactly one person with exactly two arms, two hands, and two legs. The left hand holds the phone the whole time. The right arm swings empty at the side.",
      ),
    ).toEqual({ kind: "ready" });
    expect(
      scorePersonPrompt(
        "Exactly one person with exactly two arms, two hands, and two legs. The right hand holds the phone the whole time. The left arm swings empty at the side.",
      ),
    ).toEqual({ kind: "ready" });
  });

  it("accepts both hands on one prop", () => {
    expect(
      scorePersonPrompt(
        "Exactly two hands. Both hands hold the hammer for the whole shot.",
      ),
    ).toEqual({ kind: "ready" });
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
  it("gives each passage to the readers named in the manifest", async () => {
    const prompts = await passage("prompts.md");
    const review = await passage("review.md");
    const delivered = await collectSkills(`${root}/skills`);

    expect(delivered.lead).toContain(prompts);
    expect(delivered.guide).toContain(prompts);
    expect(delivered.critic).toContain(review);
    expect(delivered.critic).not.toContain(prompts);
    expect(delivered.helper).not.toContain(prompts);
    expect(delivered.mcp).not.toContain(review);
  });
});
