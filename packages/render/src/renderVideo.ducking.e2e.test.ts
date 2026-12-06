import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { renderVideo } from "./index.js";
import { decodeAudio, loudness } from "./testing/probe.js";
import { duckedProject } from "./testing/duckedProject.js";
import { temporaryFolder } from "./testing/renderProject.js";
import { valueOf } from "./testing/valueOf.js";

async function levelUnderVoiceInDecibels(options: {
  ducked: boolean;
}): Promise<number> {
  const folder = await duckedProject(options);
  const destination = join(await temporaryFolder(), "film.mp4");
  valueOf(
    await renderVideo({ folder, outputId: "wide", destination, scale: 0.25 }),
  );
  const samples = await decodeAudio(destination);
  const withVoice = loudness({ samples, fromSeconds: 0.5, toSeconds: 1.5 });
  const musicAlone = loudness({ samples, fromSeconds: 2.6, toSeconds: 3.6 });
  return 20 * Math.log10(withVoice / musicAlone);
}

describe("ducking in the mix", () => {
  it("lowers the music while the voice speaks, and leaves it loud after the voice", async () => {
    const plain = await levelUnderVoiceInDecibels({ ducked: false });
    const ducked = await levelUnderVoiceInDecibels({ ducked: true });

    expect(plain).toBeGreaterThan(0.5);
    expect(ducked).toBeLessThan(-2);
  });
});
