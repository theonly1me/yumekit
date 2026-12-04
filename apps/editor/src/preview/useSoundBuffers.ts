import { useEffect, useState } from "react";
import type { EngineClient } from "../engine/engineClient.js";

const decodeSampleRate = 48_000;

async function decodedSound(file: Blob): Promise<AudioBuffer | undefined> {
  try {
    const decoder = new OfflineAudioContext({
      numberOfChannels: 2,
      length: 1,
      sampleRate: decodeSampleRate,
    });
    return await decoder.decodeAudioData(await file.arrayBuffer());
  } catch {
    return undefined;
  }
}

export function useSoundBuffers(options: {
  client: EngineClient;
  assetIds: string[];
}): ReadonlyMap<string, AudioBuffer> {
  const { client } = options;
  const [buffers, setBuffers] = useState<ReadonlyMap<string, AudioBuffer>>(
    new Map(),
  );
  const assetKey = [...new Set(options.assetIds)].sort().join(" ");

  useEffect(() => {
    let isCurrent = true;
    const assetIds = assetKey === "" ? [] : assetKey.split(" ");
    Promise.all(
      assetIds.map(async (assetId) => {
        const file = await client.assetFile(assetId);
        const buffer = file.ok ? await decodedSound(file.value) : undefined;
        return buffer === undefined ? undefined : ([assetId, buffer] as const);
      }),
    )
      .then((entries) => {
        if (!isCurrent) return;
        setBuffers(new Map(entries.filter((entry) => entry !== undefined)));
      })
      .catch(() => {
        if (isCurrent) setBuffers(new Map());
      });
    return () => {
      isCurrent = false;
    };
  }, [client, assetKey]);

  return buffers;
}
