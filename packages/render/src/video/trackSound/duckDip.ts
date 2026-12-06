export interface DuckDip {
  dipDecibels: number;
  speechSeconds: number;
}

export const windowSeconds = 0.1;

function energyOf(options: {
  samples: Float32Array;
  start: number;
  end: number;
}): number {
  let energy = 0;
  for (let index = options.start; index < options.end; index += 1) {
    const sample = options.samples[index] ?? 0;
    energy += sample * sample;
  }
  return energy;
}

export function duckDipOf(options: {
  dry: Float32Array;
  ducked: Float32Array;
  key: Float32Array;
  sampleRate: number;
  thresholdDecibels: number;
}): DuckDip {
  const { dry, ducked, key } = options;
  const windowLength = Math.round(windowSeconds * options.sampleRate);
  const length = Math.min(dry.length, ducked.length, key.length);
  let dryEnergy = 0;
  let duckedEnergy = 0;
  let speechWindows = 0;
  for (let start = 0; start + windowLength <= length; start += windowLength) {
    const end = start + windowLength;
    const keyPower = energyOf({ samples: key, start, end }) / windowLength;
    if (10 * Math.log10(keyPower) <= options.thresholdDecibels) continue;
    speechWindows += 1;
    dryEnergy += energyOf({ samples: dry, start, end });
    duckedEnergy += energyOf({ samples: ducked, start, end });
  }
  const dipDecibels =
    speechWindows === 0 || dryEnergy === 0
      ? 0
      : 10 * Math.log10(dryEnergy / Math.max(duckedEnergy, Number.MIN_VALUE));
  return {
    dipDecibels: Math.round(dipDecibels * 10) / 10,
    speechSeconds: Math.round(speechWindows * windowSeconds * 10) / 10,
  };
}
