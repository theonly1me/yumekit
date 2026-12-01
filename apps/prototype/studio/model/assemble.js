import { captionClip, emptyTimeline, framesOf, mediaClip } from "./clips.js";

function usedAssetIdOf(shot) {
  return shot.usedClipId ?? shot.usedPictureId;
}

export function assembleCut(options) {
  const { shots, idOf, upToShot } = options;
  const timeline = emptyTimeline();
  const track = (id) => timeline.tracks.find((each) => each.id === id);
  let start = 0;
  shots
    .filter((shot) => shot.number <= (upToShot ?? shots.length))
    .filter((shot) => usedAssetIdOf(shot) !== undefined)
    .forEach((shot) => {
      const duration = framesOf(shot.seconds);
      track("video").clips.push(
        mediaClip({
          id: idOf("c"),
          assetId: usedAssetIdOf(shot),
          start,
          duration,
        }),
      );
      const lineStart = start + framesOf(0.4);
      const lineLength = framesOf(Math.max(2.5, shot.seconds - 1.5));
      track("voice").clips.push(
        mediaClip({
          id: idOf("c"),
          assetId: `voice-${shot.id}`,
          start: lineStart,
          duration: lineLength,
        }),
      );
      track("captions").clips.push(
        captionClip({
          id: idOf("c"),
          text: shot.line,
          start: lineStart,
          duration: lineLength,
        }),
      );
      start += duration;
    });
  if (start > 0) {
    const music = mediaClip({
      id: idOf("c"),
      assetId: "music-strings",
      start: 0,
      duration: start,
    });
    music.volume = -8;
    music.fadeOut = framesOf(2);
    track("music").clips.push(music);
    track("sound").clips.push(
      mediaClip({
        id: idOf("c"),
        assetId: "sound-gulls",
        start: framesOf(0.5),
        duration: framesOf(4),
      }),
    );
  }
  return timeline;
}
