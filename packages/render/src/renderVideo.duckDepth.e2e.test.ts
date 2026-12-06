import { describe, expect, it } from "vitest";
import { measureTrackSound } from "./index.js";
import { duckedProject } from "./testing/duckedProject.js";
import { valueOf } from "./testing/valueOf.js";

async function soundOf(depthDecibels: number) {
  const folder = await duckedProject({
    ducked: true,
    ducking: { depthDecibels },
  });
  return valueOf(await measureTrackSound({ folder, outputId: "wide" }));
}

function expectedDipOf(depthDecibels: number): number {
  const keyDecibels = 20 * Math.log10(16_000 / 32_768 / Math.SQRT2) - 6;
  const compressedGain = 10 ** ((-(keyDecibels + 40) * (1 - 1 / 20)) / 20);
  const wetShare = 1 - 10 ** (-depthDecibels / 20);
  return -20 * Math.log10(wetShare * compressedGain + 1 - wetShare);
}

describe("the depth of ducking", () => {
  it("dips the music by about the gain of a compressor mixed with the dry music, never past the depth", async () => {
    const light = await soundOf(4);
    const deep = await soundOf(20);

    const lightDip = light.find((sound) => sound.trackId === "music")?.duck;
    const deepDip = deep.find((sound) => sound.trackId === "music")?.duck;
    expect(lightDip?.underTrackId).toBe("voice");
    expect(lightDip?.dipDecibels).toBeCloseTo(expectedDipOf(4), 0);
    expect(deepDip?.dipDecibels).toBeGreaterThan(expectedDipOf(20) - 1.5);
    expect(deepDip?.dipDecibels).toBeLessThan(20);
    expect(lightDip?.speechSeconds).toBeCloseTo(2, 0);
  }, 120_000);

  it("measures each track alone at the level of the final mix", async () => {
    const sounds = await soundOf(10);

    const music = sounds.find((sound) => sound.trackId === "music");
    const voice = sounds.find((sound) => sound.trackId === "voice");
    expect(voice?.duck).toBeUndefined();
    expect((music?.aloneLufs ?? 0) - (voice?.aloneLufs ?? 0)).toBeCloseTo(6, 0);
  }, 120_000);
});
