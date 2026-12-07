export const codeSceneExample = `import { defineReactScene, useSeconds, useWordCues } from "@yumekit/scene";
import { DrawnBox, Flash, PageScroll, Pointer, Shake, Sticker, WordCaptions, boxShareOf } from "@yumekit/scene-kit";

export default defineReactScene(({ props }) => {
  const seconds = useSeconds();
  const voice = typeof props.voice === "string" ? props.voice : "voice";
  const at = useWordCues({ assetId: voice }).at;
  const cut = at("page");
  const button = boxShareOf({ box: { x: 60, y: 2400, width: 960, height: 180 }, widthPixels: 1080, heightPixels: 6000, paddingPixels: 16 });
  return (
    <div style={{ position: "absolute", inset: 0, background: "#0b0b0b" }}>
      <Shake at={at("wrong")}>
        {seconds < cut ? (
          <Sticker text="Every chat" x={0.5} y={0.4} at={at("every")} tilt={-6} tone="yellow" />
        ) : (
          <PageScroll assetId="page" stickyTopPixels={160} stops={[{ at: cut, top: 0 }, { at: at("button"), top: 1900 }]}>
            <DrawnBox {...button} at={at({ phrase: "button", edge: "end" })} />
          </PageScroll>
        )}
        <Pointer x={0.7} y={0.62} at={at("here")} until={at("here") + 1.2} from="right" symbol="arrow" />
        <Sticker text="Wrong." x={0.5} y={0.7} at={at("wrong")} tilt={-10} />
      </Shake>
      <WordCaptions assetId={voice} y={0.82} />
      <Flash at={cut} />
    </div>
  );
});
`;

export const codeScenesSection = `## Code scenes and overlays

A code scene is one file with one function of time. It can show one idea for 3 seconds, or a whole short of 60 seconds with a cut every 2 to 3 seconds. Read the time with \`useSeconds()\`, and place each change on a word of the voice with \`useWordCues\`. A time written by hand drifts when the voice changes.

From \`@yumekit/scene\`:

- \`useSeconds(): number\`. The time of the scene in seconds.
- \`useWordCues({ assetId, offsetSeconds? }): { words: { text; startSeconds; endSeconds }[]; at: (phrase | { phrase, after?, occurrence?, edge? }) => number }\`. \`at("recipe box")\` is the time in the scene when the voice first says these words. It ignores case, punctuation, and apostrophes, so "youre" finds "you're". A word that the voice says more than once needs a pick: \`at({ phrase: "box", after: 0 })\` finds the first time at or after 0 seconds of the scene, \`occurrence: 2\` finds the second time, and a longer phrase is unique sooner. \`edge: "end"\` gives the end of the last word. \`offsetSeconds\` is the time of the scene when the voice starts. When the voice starts at frame 0 of the video and the scene clip starts later, it is minus the start of the clip in seconds, for example -12.4. A phrase that the voice does not say throws, and the error lists the first words of the voice.
- \`wordCues({ words, framesPerSecond, offsetSeconds? })\`: the same, without React.

From \`@yumekit/scene-kit\`. A position (\`x\`, \`y\`, \`width\`, \`height\`) is a share of the parent from 0 to 1. A time (\`at\`, \`until\`) is in seconds of the scene. A size is in \`unit\`.

- \`<Sticker text x y at until? tilt? tone? size? />\`: block letters on a plate, tilted, that pop in. \`tone\`: "red", "yellow", "white", "black", "blue".
- \`<DrawnBox x y width height at until? drawSeconds? color? thickness? />\`: a box that draws itself around a thing.
- \`<Pointer x y at until? from? symbol? size? color? />\`: a pointer whose tip arrives at x, y. The drawn arrow has a dark edge, so it shows on a light page and on a dark one. \`from\`: "left", "right", "above", "below". \`symbol\`: "arrow" (drawn) or "hand" (the emoji of the system, which differs between systems).
- \`<Highlight at sweepSeconds? color? ink?>words</Highlight>\`: a marker stroke behind a run of text.
- \`<Mark kind at until? drawSeconds? color? thickness?>target</Mark>\`: a mark that belongs to its target, drawn at \`at\`. \`kind\`: "strike" or "underline" for text, where the line goes through or under each line of the text; "x" or "circle" for any part. Put the target inside the mark, so the mark moves, scales, and leaves with it. Use one mark for each target, and never draw a free line, X, or circle over a part.
- \`<WordCaptions assetId offsetSeconds? wordsPerPage? y? size? color? accent? uppercase? backing? />\`: large captions, a few words at a time, with the spoken word in the accent color. Give \`backing\` a color, for example \`"rgba(0,0,0,0.72)"\`, when the captions sit on text or a busy picture. Use it in place of a captions track when the captions are part of the design.
- \`<ChatScreen title? theme? size? messages />\`: a generic chat app. \`size\` scales the text and the bubbles (1 is the default). Each message is \`{ from: "person" | "assistant" | "other", text, at, name?, charactersPerSecond? }\`. An assistant reply types itself. It has no logo and no brand: name things in your own words.
- \`<PageScroll assetId stops stickyTopPixels? easeSeconds? boxAspect? background?>children</PageScroll>\`: a tall screenshot from \`capture_page\` that fills the width and scrolls. Each stop is \`{ at, top }\`: from \`at\`, it eases to the pixel row \`top\` at the top of the picture. It never zooms and never scrolls past the end. \`stickyTopPixels\` keeps the header of the page fixed. Children sit on the page: \`boxShareOf({ box, widthPixels, heightPixels, paddingPixels? })\` turns a box from \`capture_page\` into the shares of a \`DrawnBox\`.
- \`<Picture assetId x y width at? until? tilt? pop? shadow? />\`: one picture, such as a cut out from \`cut_out_subject\`.
- \`<Flash at seconds? color? />\`: a white frame that fades, on a hard cut. It starts on full white at the first frame on or after \`at\`, and fades over \`seconds\` (default 0.15), never fewer than 3 frames.
- \`<Shake at seconds? strength?>children</Shake>\` and \`<SlowZoom from? to? startSeconds? endSeconds originX? originY?>children</SlowZoom>\`.

Check each cue with \`contact_sheet\` and \`at_seconds\`: give the time of each cue plus 0.1 seconds, and the end of each scroll.

Before a render, call \`contact_sheet\` with \`at_clip_edges\`. It warns about text that another part covers, a part that is mostly outside the picture, a mark whose target does not show, and a frame with nothing but a caption. An overlap on purpose, such as a title on a picture, gives no warning when its element has \`data-overlap="intended"\`. Captions in your own code need \`data-caption\` on their element, so the check can tell them from the picture.

### Example: a short with cues and overlays

Props for put_scene: \`{"voice": "voice"}\`. The assets "voice" and "page" must exist.

\`\`\`tsx
${codeSceneExample.trimEnd()}
\`\`\`
`;
