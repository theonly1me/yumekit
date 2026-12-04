import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { closeBrowser, openEditor } from "../testing/editorPage.js";
import { runEngine, type RunningEngine } from "../testing/runEngine.js";
import { buildSoundProject } from "../testing/soundProject.js";

const tuneSeconds = 2;

const soundLogSchema = z.object({
  decodedSeconds: z.array(z.number()),
  starts: z.array(
    z.object({
      when: z.number(),
      offset: z.number(),
      duration: z.number(),
      contextTime: z.number(),
      bufferSeconds: z.number(),
    }),
  ),
});

let engine: RunningEngine | undefined;

function runningEngine(): RunningEngine {
  if (engine === undefined) throw new Error("The engine did not start");
  return engine;
}

function recordSound(): void {
  const decodedSeconds: number[] = [];
  const starts: unknown[] = [];
  class RecordedSource extends AudioBufferSourceNode {
    override start(...timing: [number?, number?, number?]) {
      const [when, offset, duration] = timing;
      starts.push({
        when,
        offset,
        duration,
        contextTime: this.context.currentTime,
        bufferSeconds: this.buffer?.duration,
      });
      super.start(...timing);
    }
  }
  class RecordedDecoder extends OfflineAudioContext {
    override async decodeAudioData(
      ...decoding: Parameters<OfflineAudioContext["decodeAudioData"]>
    ) {
      const buffer = await super.decodeAudioData(...decoding);
      decodedSeconds.push(buffer.duration);
      return buffer;
    }
  }
  Object.assign(window, {
    yumekitSoundLog: { decodedSeconds, starts },
    AudioBufferSourceNode: RecordedSource,
    OfflineAudioContext: RecordedDecoder,
  });
}

function stopSoundClock(): void {
  class StoppedSound extends AudioContext {
    override get state(): AudioContextState {
      return "suspended";
    }
    override get currentTime(): number {
      return 0;
    }
  }
  Object.assign(window, { AudioContext: StoppedSound });
}

async function openRecordingEditor(options: { frame: number }) {
  const editor = await openEditor(runningEngine().url);
  await editor.page.context().addInitScript(recordSound);
  await editor.page.reload();
  const soundLog = async () =>
    soundLogSchema.parse(
      await editor.page.evaluate(() => {
        const log: unknown = Reflect.get(window, "yumekitSoundLog");
        return log;
      }),
    );
  await expect
    .poll(async () => (await soundLog()).decodedSeconds)
    .toContainEqual(expect.closeTo(tuneSeconds, 2));
  await editor.page
    .getByRole("slider", { name: "Position in the video" })
    .fill(String(options.frame));
  return { ...editor, soundLog };
}

async function tuneStartAfterPlay(options: { frame: number }) {
  const editor = await openRecordingEditor(options);
  await editor.page.getByRole("button", { name: "Play" }).click();
  await expect
    .poll(async () => (await editor.soundLog()).starts.length)
    .toBeGreaterThanOrEqual(1);
  const { starts } = await editor.soundLog();
  const tune = starts.find(
    (start) => Math.abs(start.bufferSeconds - tuneSeconds) < 0.01,
  );
  return { editor, tune };
}

beforeAll(async () => {
  engine = await runEngine({ fakeAgent: true, withVoiceServer: true });
  await buildSoundProject(engine);
});

afterAll(async () => {
  await closeBrowser();
  await engine?.remove();
});

describe("the sound of the preview", () => {
  it("starts the music ahead on the sound clock, from its first sample, when play starts at frame 0", async () => {
    const { editor, tune } = await tuneStartAfterPlay({ frame: 0 });

    expect(tune?.offset).toBeCloseTo(0, 6);
    expect(tune?.duration).toBeCloseTo(tuneSeconds, 6);
    expect((tune?.when ?? 0) - (tune?.contextTime ?? 0)).toBeGreaterThan(0);
    await expect.poll(() => editor.scrubberFrame()).toBeGreaterThan(5);
    await editor.close();
  });

  it("joins the music one second in when play starts at frame 30", async () => {
    const { editor, tune } = await tuneStartAfterPlay({ frame: 30 });

    expect(tune?.offset).toBeCloseTo(1, 6);
    expect(tune?.duration).toBeCloseTo(1, 6);
    await editor.close();
  });

  it("moves the playhead with no sound when the sound clock does not run", async () => {
    const editor = await openEditor(runningEngine().url);
    await editor.page.context().addInitScript(stopSoundClock);
    await editor.page.reload();

    await editor.page.getByRole("button", { name: "Play" }).click();

    await expect.poll(() => editor.scrubberFrame()).toBeGreaterThan(10);
    await editor.close();
  });
});
