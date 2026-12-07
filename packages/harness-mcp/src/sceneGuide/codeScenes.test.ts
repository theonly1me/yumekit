import { checkSceneCode } from "@yumekit/render";
import { describe, expect, it } from "vitest";
import { sceneGuide } from "./index.js";
import { codeSceneExample } from "./codeScenes.js";

const overlayNames = [
  "Sticker",
  "DrawnBox",
  "Pointer",
  "Highlight",
  "Mark",
  "WordCaptions",
  "ChatScreen",
  "PageScroll",
  "Picture",
  "Flash",
  "Shake",
  "SlowZoom",
];

describe("the part Code scenes and overlays of the scene guide", () => {
  it("has an example that passes the check of scene code", async () => {
    expect(
      await checkSceneCode({ sceneId: "short", code: codeSceneExample }),
    ).toEqual({ ok: true, value: { checked: true } });
  });

  it("names each overlay part with its props", async () => {
    for (const name of overlayNames) {
      expect(sceneGuide).toContain(`<${name} `);
    }
    const allParts = `import { defineReactScene } from "@yumekit/scene";
import { ${overlayNames.join(", ")} } from "@yumekit/scene-kit";
export default defineReactScene(() => (
  <>
    <Sticker text="a" x={0} y={0} at={0} until={1} tilt={1} tone="blue" size={5} />
    <DrawnBox x={0} y={0} width={1} height={1} at={0} until={1} drawSeconds={1} color="red" thickness={1} />
    <Pointer x={0} y={0} at={0} until={1} from="above" symbol="hand" size={5} />
    <Highlight at={0} sweepSeconds={1} color="red" ink="black">a</Highlight>
    <Mark kind="x" at={0} until={1} drawSeconds={1} color="red" thickness={1}>a</Mark>
    <WordCaptions assetId="v" offsetSeconds={0} wordsPerPage={2} y={1} size={5} color="red" accent="blue" uppercase={false} />
    <ChatScreen title="a" theme="dark" messages={[{ from: "other", text: "a", at: 0, name: "b", charactersPerSecond: 9 }]} />
    <PageScroll assetId="p" stops={[{ at: 0, top: 0 }]} stickyTopPixels={1} easeSeconds={1} boxAspect={1} background="red" />
    <Picture assetId="p" x={0} y={0} width={1} at={0} until={1} tilt={1} pop shadow />
    <Flash at={0} seconds={1} color="red" />
    <Shake at={0} seconds={1} strength={1}>a</Shake>
    <SlowZoom from={1} to={2} startSeconds={0} endSeconds={1} originX={0} originY={0}>a</SlowZoom>
  </>
));
`;
    expect(await checkSceneCode({ sceneId: "parts", code: allParts })).toEqual({
      ok: true,
      value: { checked: true },
    });
  });
});
