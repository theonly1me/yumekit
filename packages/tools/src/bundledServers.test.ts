import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { findBundledServers } from "./bundledServers.js";

describe("findBundledServers", () => {
  it("resolves the Gemini server by the name gemini and passes its key and its variables", async () => {
    const servers = await findBundledServers();

    expect(servers["gemini"]).toEqual({
      command: process.execPath,
      args: [
        fileURLToPath(
          new URL("../../../tools/gemini-media/dist/main.js", import.meta.url),
        ),
      ],
      passEnvironment: [
        "GEMINI_API_KEY",
        "YUMEKIT_GEMINI_VIDEO_MODEL",
        "YUMEKIT_GEMINI_VIDEO_USD_PER_MILLION_TOKENS",
      ],
    });
  });

  it("resolves the fal server by the name fal and passes it FAL_KEY", async () => {
    const servers = await findBundledServers();

    expect(servers["fal"]).toEqual({
      command: process.execPath,
      args: [
        fileURLToPath(
          new URL("../../../tools/fal-media/dist/main.js", import.meta.url),
        ),
      ],
      passEnvironment: ["FAL_KEY"],
    });
  });

  it("resolves the MAGI-2 server of Sand AI by the name sand and passes it SAND_API_KEY", async () => {
    const servers = await findBundledServers();

    expect(servers["sand"]).toEqual({
      command: process.execPath,
      args: [
        fileURLToPath(
          new URL("../../../tools/sand-media/dist/main.js", import.meta.url),
        ),
      ],
      passEnvironment: ["SAND_API_KEY"],
    });
  });

  it.each([
    { name: "beatapi", folder: "beatapi-media", variable: "BEATAPI_API_KEY" },
    { name: "xai", folder: "xai-media", variable: "XAI_API_KEY" },
    {
      name: "elevenlabs",
      folder: "elevenlabs-media",
      variable: "ELEVENLABS_API_KEY",
    },
    {
      name: "epidemic",
      folder: "epidemic-media",
      variable: "EPIDEMIC_SOUND_MCP_KEY",
    },
  ])("connects $name with only its provider key", async (entry) => {
    const servers = await findBundledServers();
    expect(servers[entry.name]).toEqual({
      command: process.execPath,
      args: [
        fileURLToPath(
          new URL(
            `../../../tools/${entry.folder}/dist/main.js`,
            import.meta.url,
          ),
        ),
      ],
      passEnvironment: [entry.variable],
    });
  });

  it("resolves the Sarvam speech server by the name sarvam and passes it SARVAM_API_KEY", async () => {
    const servers = await findBundledServers();

    expect(servers["sarvam"]).toEqual({
      command: process.execPath,
      args: [
        fileURLToPath(
          new URL("../../../tools/sarvam-media/dist/main.js", import.meta.url),
        ),
      ],
      passEnvironment: ["SARVAM_API_KEY"],
    });
  });

  it("resolves the local voice by the name local-voice and passes it the configuration folder", async () => {
    const servers = await findBundledServers();

    expect(servers["local-voice"]).toEqual({
      command: process.execPath,
      args: [
        fileURLToPath(
          new URL("../../../tools/local-voice/dist/main.js", import.meta.url),
        ),
      ],
      passEnvironment: ["YUMEKIT_CONFIG_DIRECTORY"],
    });
  });

  it("resolves the music of this computer by the name local-music, with no key and no variable", async () => {
    const servers = await findBundledServers();

    expect(servers["local-music"]).toEqual({
      command: process.execPath,
      args: [
        fileURLToPath(
          new URL("../../../tools/local-music/dist/main.js", import.meta.url),
        ),
      ],
    });
  });

  it("resolves the pictures of Codex by the name codex, with no key and the Codex folder and program path", async () => {
    const servers = await findBundledServers();

    expect(servers["codex"]).toEqual({
      command: process.execPath,
      args: [
        fileURLToPath(
          new URL("../../../tools/codex-images/dist/main.js", import.meta.url),
        ),
      ],
      passEnvironment: [
        "CODEX_HOME",
        "YUMEKIT_CODEX_PATH",
        "YUMEKIT_CODEX_MODEL",
        "YUMEKIT_CODEX_EFFORT",
      ],
    });
  });
});
