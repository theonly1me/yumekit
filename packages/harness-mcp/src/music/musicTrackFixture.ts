import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import type { Harness } from "../testing/harnessFixture.js";

const runFile = promisify(execFile);

const volumes = {
  "quiet-then-rising": "if(lt(t,6),0.02,min(1,(t-6)/8))",
  "loud-then-fading": "max(0.02,1-t/8)",
} as const;

export async function track(options: {
  harness: Harness;
  shape: keyof typeof volumes;
}): Promise<string> {
  const file = join(options.harness.folder, "..", `${options.shape}.wav`);
  await runFile("ffmpeg", [
    ...[
      "-v",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      "anoisesrc=d=14:a=0.5:seed=7",
    ],
    ...["-af", `volume='${volumes[options.shape]}':eval=frame`, file],
  ]);
  await options.harness.call({
    name: "import_asset",
    arguments: { asset_id: options.shape, kind: "audio", source_path: file },
  });
  return options.shape;
}
