import { startHarness, type Harness } from "./harnessFixture.js";

export async function voiceInTwoClips(): Promise<Harness> {
  const harness = await startHarness();
  await harness.call({
    name: "generate_asset",
    arguments: {
      asset_id: "voice",
      capability: "speech",
      server: "sample",
      input: { text: "one two three four five six seven eight" },
    },
  });
  await harness.call({
    name: "put_scene",
    arguments: {
      scene_id: "intro",
      title: "Intro",
      kit_component: "title-card",
      props: { heading: "Hi" },
    },
  });
  await harness.call({
    name: "set_timeline",
    arguments: {
      output_id: "wide",
      tracks: [
        {
          id: "main",
          kind: "scene",
          clips: [{ scene_id: "intro", start_frame: 0, duration_frames: 120 }],
        },
        {
          id: "voice-track",
          kind: "audio",
          clips: [
            {
              id: "first-half",
              asset_id: "voice",
              start_frame: 0,
              duration_frames: 36,
            },
            {
              id: "second-half",
              asset_id: "voice",
              start_frame: 50,
              duration_frames: 36,
              asset_start_frame: 36,
            },
          ],
        },
      ],
    },
  });
  return harness;
}
