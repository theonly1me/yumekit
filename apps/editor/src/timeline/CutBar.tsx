import type { FilmChapters } from "../chapters/filmChapters.js";
import type { SceneClip, Snapshot, Timeline } from "../engine/snapshot.js";
import { videoFrameOf } from "./clipFacts.js";
import { CropControls } from "./CropControls.js";
import { FrameControls } from "./FrameControls.js";
import "./cut.css";
import type { TimelineEdits } from "./timelineEdits.js";
import type { ZoomFocus } from "./useTimelineZoom.js";

function chapterRange(options: {
  chapter: FilmChapters["chapters"][number];
  lengthFrames: number;
}): { startShare: number; endShare: number } | undefined {
  const clips = options.chapter.cards.map((card) => card.clip);
  if (clips.length === 0) return undefined;
  const start = Math.min(...clips.map((clip) => clip.startFrame));
  const end = Math.max(
    ...clips.map((clip) => clip.startFrame + clip.durationFrames),
  );
  return {
    startShare: start / options.lengthFrames,
    endShare: end / options.lengthFrames,
  };
}

function clipOf(options: {
  timeline: Timeline;
  clipId: string | undefined;
}): Timeline["tracks"][number]["clips"][number] | undefined {
  return options.timeline.tracks
    .flatMap((track) => [...track.clips])
    .find((clip) => clip.id === options.clipId);
}

export function CutBar(props: {
  film: FilmChapters;
  snapshot: Snapshot;
  timeline: Timeline;
  lengthFrames: number;
  frame: number;
  selectedClipId: string | undefined;
  onFocus: ZoomFocus;
  onZoom: (factor: number) => void;
  edits: TimelineEdits;
}) {
  const { film, lengthFrames, frame } = props;
  const clip = clipOf({
    timeline: props.timeline,
    clipId: props.selectedClipId,
  });
  const canSplit =
    clip !== undefined &&
    frame > clip.startFrame &&
    frame < clip.startFrame + clip.durationFrames;
  const sceneClip: SceneClip | undefined =
    clip !== undefined && "sceneId" in clip ? clip : undefined;
  const { outputId } = props.timeline;
  const videoFrame =
    sceneClip === undefined
      ? undefined
      : videoFrameOf({ snapshot: props.snapshot, outputId, clip: sceneClip });
  const outputLabel =
    props.snapshot.project.outputs.find((each) => each.id === outputId)
      ?.label ?? "this shape";
  return (
    <div className="cut-bar">
      <div
        className="chapter-bar"
        role="group"
        aria-label="Show a part of the film"
      >
        <button
          type="button"
          onClick={() => {
            props.onFocus({ startShare: 0, endShare: 1 });
          }}
        >
          Whole film
        </button>
        {film.isSplit
          ? film.chapters.map((chapter) => {
              const range = chapterRange({ chapter, lengthFrames });
              return (
                <button
                  key={chapter.id}
                  type="button"
                  disabled={range === undefined}
                  onClick={() => {
                    if (range !== undefined) props.onFocus(range);
                  }}
                >
                  {chapter.number}. {chapter.title}
                </button>
              );
            })
          : undefined}
      </div>
      <span
        className="zoom-buttons"
        role="group"
        aria-label="Zoom the timeline"
      >
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => {
            props.onZoom(1 / 1.5);
          }}
        >
          −
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => {
            props.onZoom(1.5);
          }}
        >
          +
        </button>
      </span>
      <button
        type="button"
        disabled={!canSplit}
        title={canSplit ? undefined : "Pick a clip under the playhead first."}
        onClick={() => {
          if (clip !== undefined && canSplit) {
            props.edits
              .splitClip({ clipId: clip.id, atFrame: frame })
              .catch(() => undefined);
          }
        }}
      >
        Split at the playhead
      </button>
      {sceneClip === undefined ? undefined : (
        <CropControls
          key={sceneClip.id}
          clip={sceneClip}
          onCrop={(crop) => {
            props.edits
              .cropClip({ clipId: sceneClip.id, crop })
              .catch(() => undefined);
          }}
        />
      )}
      {videoFrame?.shapesDiffer === true ? (
        <FrameControls
          key={`${videoFrame.scene.id}-frame`}
          frame={videoFrame}
          shapeName={outputLabel}
          onFrame={(focus) => {
            props.edits
              .frameClip({ scene: videoFrame.scene, focus })
              .catch(() => undefined);
          }}
        />
      ) : undefined}
    </div>
  );
}
