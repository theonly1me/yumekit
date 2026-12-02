import { useState } from "react";
import type { VideoFrame } from "./clipFacts.js";

export interface Focus {
  x: number;
  y: number;
}

const centered: Focus = { x: 0.5, y: 0.5 };

const sliders = [
  { field: "x", label: "Left to right" },
  { field: "y", label: "Top to bottom" },
] as const;

function focusOf(frame: VideoFrame): Focus | undefined {
  const focus = frame.scene.source.props["focus"];
  if (typeof focus !== "object" || focus === null || Array.isArray(focus)) {
    return undefined;
  }
  const { x, y } = focus;
  return typeof x === "number" && typeof y === "number" ? { x, y } : undefined;
}

export function FrameControls(props: {
  frame: VideoFrame;
  shapeName: string;
  onFrame: (focus: Focus | null) => void;
}) {
  const saved = focusOf(props.frame);
  const [focus, setFocus] = useState<Focus>(saved ?? centered);
  const commit = () => {
    props.onFrame(focus);
  };
  return (
    <fieldset className="frame-controls">
      <legend>Frame for {props.shapeName}</legend>
      {saved === undefined ? (
        <p className="fact">
          The clip has another shape. Move the frame to keep the subject in
          view.
        </p>
      ) : undefined}
      {sliders.map((slider) => (
        <label key={slider.field}>
          {slider.label}
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={focus[slider.field]}
            onChange={(event) => {
              setFocus({
                ...focus,
                [slider.field]: Number(event.target.value),
              });
            }}
            onPointerUp={commit}
            onKeyUp={commit}
          />
        </label>
      ))}
      <button
        type="button"
        onClick={() => {
          setFocus(centered);
          props.onFrame(saved === undefined ? centered : null);
        }}
      >
        {saved === undefined ? "Keep the center" : "Clear the frame"}
      </button>
    </fieldset>
  );
}
