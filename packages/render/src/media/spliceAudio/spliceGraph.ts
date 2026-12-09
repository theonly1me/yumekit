export interface SplicePlan {
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  patchSeconds: number;
  gainDecibels: number;
  fadeSeconds: number;
}

const sameFormat =
  "aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=mono";

function fadeOf(options: { seconds: number; fadeSeconds: number }): number {
  return Math.max(0, Math.min(options.fadeSeconds, options.seconds / 2));
}

export function spliceGraphOf(plan: SplicePlan): string {
  const { startSeconds, endSeconds, durationSeconds, patchSeconds } = plan;
  const tailSeconds = durationSeconds - endSeconds;
  const headFade = fadeOf({
    seconds: startSeconds,
    fadeSeconds: plan.fadeSeconds,
  });
  const patchFade = fadeOf({
    seconds: patchSeconds,
    fadeSeconds: plan.fadeSeconds,
  });
  const tailFade = fadeOf({
    seconds: tailSeconds,
    fadeSeconds: plan.fadeSeconds,
  });
  const parts = [
    ...(startSeconds > 0
      ? [
          `[0:a]atrim=start=0:end=${String(startSeconds)},asetpts=PTS-STARTPTS,${sameFormat},afade=t=out:st=${String(startSeconds - headFade)}:d=${String(headFade)}[head]`,
        ]
      : []),
    `[1:a]${sameFormat},volume=${String(plan.gainDecibels)}dB,afade=t=in:st=0:d=${String(patchFade)},afade=t=out:st=${String(patchSeconds - patchFade)}:d=${String(patchFade)}[patch]`,
    ...(tailSeconds > 0
      ? [
          `[0:a]atrim=start=${String(endSeconds)},asetpts=PTS-STARTPTS,${sameFormat},afade=t=in:st=0:d=${String(tailFade)}[tail]`,
        ]
      : []),
  ];
  const labels = [
    ...(startSeconds > 0 ? ["[head]"] : []),
    "[patch]",
    ...(tailSeconds > 0 ? ["[tail]"] : []),
  ];
  return [
    ...parts,
    `${labels.join("")}concat=n=${String(labels.length)}:v=0:a=1[spliced]`,
  ].join(";");
}
