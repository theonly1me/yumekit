import { expect, it } from "vitest";
import { createCliWorkspace } from "../../testing/runCli.js";

it("saves one gateway for four services and restores direct credentials on removal", async () => {
  const workspace = await createCliWorkspace();
  const endpoint =
    "https://gateway.ai.cloudflare.com/v1/0123456789abcdef0123456789abcdef/studio";
  const token = "fictional-test-token";
  const saved = await workspace.runWithInput({
    args: ["keys", "gateway", endpoint],
    input: token,
  });
  expect(saved.exitCode).toBe(0);
  const listed = await workspace.run(["keys"]);
  for (const name of [
    "OPENAI_API_KEY",
    "BEATAPI_API_KEY",
    "SARVAM_API_KEY",
    "ELEVENLABS_API_KEY",
  ]) {
    expect(listed.stdout).toContain(name + ": gateway");
  }
  expect(await workspace.run(["keys", "gateway"])).toMatchObject({
    exitCode: 0,
    stdout: endpoint + "\n",
  });
  expect(JSON.stringify([listed, saved])).not.toContain(token);
  expect((await workspace.run(["keys", "gateway", "remove"])).exitCode).toBe(0);
  expect((await workspace.run(["keys", "gateway"])).stdout).toBe("direct\n");
});
