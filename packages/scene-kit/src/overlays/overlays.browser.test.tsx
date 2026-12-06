import { defineReactScene, type SceneAsset } from "@yumekit/scene";
import type { ReactNode } from "react";
import { describe, expect, it, onTestFinished } from "vitest";
import { Flash, PageScroll, Sticker, WordCaptions } from "../index.js";
import { tallOutput } from "../testing/mountKitScene.js";

async function mountOverlay(options: {
  draw: () => ReactNode;
  assets?: Record<string, SceneAsset>;
}) {
  const element = document.createElement("div");
  element.style.cssText =
    "position:relative;width:1080px;height:1920px;overflow:hidden";
  document.body.append(element);
  const assets = new Map(Object.entries(options.assets ?? {}));
  const mounted = await defineReactScene(options.draw).mount({
    element,
    output: tallOutput,
    framesPerSecond: 30,
    durationFrames: 300,
    props: {},
    findAsset: (assetId) => assets.get(assetId),
  });
  onTestFinished(() => {
    mounted.dispose();
    element.remove();
  });
  return { element, mounted };
}

const pixel =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

describe("overlay parts", () => {
  it("shows a sticker only from its cue, popping in", async () => {
    const { element, mounted } = await mountOverlay({
      draw: () => <Sticker text="Wrong" x={0.5} y={0.5} at={1} />,
    });
    await mounted.seek(29);
    expect(element.textContent).toBe("");
    await mounted.seek(30);
    expect(
      element.querySelector("[data-overlay=sticker]")?.getAttribute("style"),
    ).toContain("scale(0)");
    await mounted.seek(60);
    expect(element.textContent).toBe("Wrong");
    expect(
      element.querySelector("[data-overlay=sticker]")?.getAttribute("style"),
    ).toContain("scale(1)");
  });

  it("scrolls a tall screenshot by translation only, held inside the picture", async () => {
    const { element, mounted } = await mountOverlay({
      draw: () => (
        <PageScroll
          assetId="page"
          stops={[
            { at: 0, top: 0 },
            { at: 1, top: 99999 },
          ]}
        />
      ),
      assets: {
        page: {
          url: pixel,
          kind: "image",
          widthPixels: 1080,
          heightPixels: 5760,
        },
      },
    });
    await mounted.seek(90);
    const layer = element.querySelector<HTMLElement>(
      "[data-overlay=page-scroll] > div",
    );
    expect(layer?.style.transform).toBe("translateY(-66.6667%)");
    expect(layer?.style.transform).not.toContain("scale");
  });

  it("captions the words of the voice and marks the word being spoken", async () => {
    const words = ["Write", "it", "down."].map((...[text, index]) => ({
      text,
      startFrame: index * 15,
      endFrame: index * 15 + 12,
    }));
    const { element, mounted } = await mountOverlay({
      draw: () => <WordCaptions assetId="voice" accent="rgb(255, 0, 0)" />,
      assets: { voice: { url: "", kind: "audio", words } },
    });
    await mounted.seek(16);
    const spans = [
      ...element.querySelectorAll<HTMLElement>(
        "[data-overlay=word-captions] span span",
      ),
    ];
    expect(spans.map((span) => span.textContent)).toEqual([
      "Write",
      " it",
      " down.",
    ]);
    expect(spans.map((span) => span.style.color)).toEqual([
      "",
      "rgb(255, 0, 0)",
      "",
    ]);
  });

  it("opens a flash between two frames on full white", async () => {
    const { element, mounted } = await mountOverlay({
      draw: () => <Flash at={1.01} seconds={0.05} />,
    });
    const opacityAt = async (frame: number) => {
      await mounted.seek(frame);
      return element.querySelector<HTMLElement>("[data-overlay=flash]")?.style
        .opacity;
    };
    expect(await opacityAt(30)).toBeUndefined();
    expect(await opacityAt(31)).toBe("1");
    expect(Number(await opacityAt(32))).toBeGreaterThan(0.5);
  });
});
