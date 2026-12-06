import type { MixLoudness, TrackSound } from "@yumekit/render";

function trackLineOf(sound: TrackSound): string {
  const alone = `"${sound.trackId}" alone ${sound.aloneLufs.toFixed(1)} LUFS`;
  if (sound.duck === undefined) return alone;
  const { dipDecibels, speechSeconds, underTrackId } = sound.duck;
  return speechSeconds === 0
    ? `${alone}, and it never ducks, because "${underTrackId}" stays under the threshold`
    : `${alone}, and it dips ${dipDecibels.toFixed(1)} dB while "${underTrackId}" speaks`;
}

function trackDataOf(sound: TrackSound) {
  return {
    track_id: sound.trackId,
    alone_lufs: sound.aloneLufs,
    ...(sound.duck === undefined
      ? {}
      : {
          duck: {
            under_track_id: sound.duck.underTrackId,
            dip_db: sound.duck.dipDecibels,
            speech_seconds: sound.duck.speechSeconds,
          },
        }),
  };
}

export function soundReportOf(options: {
  loudness: MixLoudness | undefined;
  tracks: TrackSound[];
}) {
  const { loudness, tracks } = options;
  return {
    lines: [
      ...(loudness === undefined
        ? []
        : [
            `Measured sound: ${loudness.integratedLufs.toFixed(1)} LUFS integrated, true peak ${loudness.truePeakDecibels.toFixed(1)} dBTP.`,
          ]),
      ...(tracks.length === 0
        ? []
        : [
            `Each track in the final mix: ${tracks.map(trackLineOf).join("; ")}.`,
          ]),
    ],
    data: {
      ...(loudness === undefined
        ? {}
        : {
            loudness: {
              integrated_lufs: loudness.integratedLufs,
              true_peak_dbtp: loudness.truePeakDecibels,
            },
          }),
      ...(tracks.length === 0 ? {} : { tracks: tracks.map(trackDataOf) }),
    },
  };
}
