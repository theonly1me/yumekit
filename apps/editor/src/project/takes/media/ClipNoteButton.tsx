import type { CutClip } from "./cutClips.js";

export function ClipNoteButton(props: {
  clip: CutClip | undefined;
  onNote: (mark: {
    seconds: number;
    endSeconds: number;
    clipId: string;
  }) => void;
}) {
  const { clip } = props;
  return (
    <button
      type="button"
      className="mark-moment"
      disabled={clip === undefined}
      onClick={() => {
        if (clip === undefined) return;
        props.onNote({
          seconds: clip.seconds,
          endSeconds: clip.endSeconds,
          clipId: clip.clipId,
        });
      }}
    >
      {clip === undefined
        ? "Note on this clip"
        : `Note on the clip "${clip.name}"`}
    </button>
  );
}
