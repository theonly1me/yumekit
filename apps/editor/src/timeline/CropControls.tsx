import { useState } from "react";
import type { SceneClip } from "../engine/snapshot.js";

export interface Crop {
  centerX: number;
  centerY: number;
  zoom: number;
}

const wholePicture: Crop = { centerX: 0.5, centerY: 0.5, zoom: 1 };

const sliders = [
  { field: "zoom", label: "Zoom", min: 1, max: 4, step: 0.1 },
  { field: "centerX", label: "Left to right", min: 0, max: 1, step: 0.01 },
  { field: "centerY", label: "Top to bottom", min: 0, max: 1, step: 0.01 },
] as const;

export function CropControls(props: {
  clip: SceneClip;
  onCrop: (crop: Crop | null) => void;
}) {
  const [crop, setCrop] = useState<Crop>(props.clip.crop ?? wholePicture);
  const commit = () => {
    props.onCrop(crop.zoom === 1 ? null : crop);
  };
  return (
    <fieldset className="crop-controls">
      <legend>Crop for this shape</legend>
      {sliders.map((slider) => (
        <label key={slider.field}>
          {slider.label}
          <input
            type="range"
            min={slider.min}
            max={slider.max}
            step={slider.step}
            value={crop[slider.field]}
            onChange={(event) => {
              setCrop({ ...crop, [slider.field]: Number(event.target.value) });
            }}
            onPointerUp={commit}
            onKeyUp={commit}
          />
        </label>
      ))}
      <button
        type="button"
        disabled={props.clip.crop === undefined}
        onClick={() => {
          setCrop(wholePicture);
          props.onCrop(null);
        }}
      >
        Show the whole picture
      </button>
    </fieldset>
  );
}
