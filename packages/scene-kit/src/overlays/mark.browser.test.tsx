import { defineReactScene } from "@yumekit/scene";
import type { ReactNode } from "react";
import { describe, expect, it, onTestFinished } from "vitest";
import { Mark } from "../index.js";
import { tallOutput } from "../testing/mountKitScene.js";

async function mountMark(draw: () => ReactNode) {
  const element = document.createElement("div");
  element.style.cssText =
    "position:relative;width:1080px;height:1920px;overflow:hidden";
  document.body.append(element);
  const mounted = await defineReactScene(draw).mount({
    element,
    output: tallOutput,
    framesPerSecond: 30,
    durationFrames: 300,
    props: {},
    findAsset: () => undefined,
  });
  onTestFinished(() => {
    mounted.dispose();
    element.remove();
  });
  return { element, mounted };
}

const bubble = (
  <p style={{ width: 400, fontSize: 48, margin: 0 }}>
    I think the new prompt is better
  </p>
);

describe("a mark on its target", () => {
  it("strikes each line of the text only from its cue", async () => {
    const { element, mounted } = await mountMark(() => (
      <Mark kind="strike" at={1}>
        {bubble}
      </Mark>
    ));
    await mounted.seek(29);
    expect(element.querySelector("[data-mark]")).toBeNull();
    await mounted.seek(45);
    const mark = element.querySelector<HTMLElement>("[data-mark=strike]");
    expect(mark?.style.textDecorationLine).toBe("line-through");
    expect(element.querySelector("svg")).toBeNull();
  });

  it("draws an X that fits the box of its target and leaves at until", async () => {
    const { element, mounted } = await mountMark(() => (
      <div style={{ position: "absolute", left: 100, top: 300 }}>
        <Mark kind="x" at={0} until={2}>
          <div style={{ width: 500, height: 200, background: "#ffffff" }} />
        </Mark>
      </div>
    ));
    await mounted.seek(30);
    const target = element.querySelector("[data-mark-target]");
    const drawing = element.querySelector("[data-mark=x] svg");
    expect(drawing?.getBoundingClientRect().toJSON()).toEqual(
      target?.parentElement?.getBoundingClientRect().toJSON(),
    );
    expect(drawing?.getAttribute("data-overlap")).toBe("intended");
    await mounted.seek(60);
    expect(element.querySelector("[data-mark]")).toBeNull();
    expect(element.querySelector("[data-mark-target]")).not.toBeNull();
  });
});
