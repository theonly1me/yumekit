import { shotColors, shotLights } from "@yumekit/project/takes";
import type { BoardCall } from "./boardCalls.js";
import type { NumberedShot } from "./shotFacts.js";
import "./shotLook.css";

function wordsOf(choice: string | undefined): string {
  if (choice === undefined) return "not set";
  const words = choice.replaceAll("-", " ");
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

function nextOf(options: {
  choices: readonly string[];
  current: string | undefined;
}): string | null {
  const index =
    options.current === undefined
      ? -1
      : options.choices.indexOf(options.current);
  return options.choices[index + 1] ?? null;
}

const looks = [
  { field: "light", name: "Light", choices: shotLights },
  { field: "color", name: "Color", choices: shotColors },
] as const;

export function ShotLook(props: { shot: NumberedShot; call: BoardCall }) {
  const { shot } = props.shot;
  return (
    <div className="shot-look" role="group" aria-label="Camera choices">
      {looks.map((look) => {
        const current = shot.camera[look.field];
        return (
          <button
            key={look.field}
            type="button"
            className="shot-look-choice"
            title={`Change the ${look.field}`}
            onClick={() => {
              props.call({
                name: "set_shot_look",
                input: {
                  shot_id: shot.id,
                  [look.field]: nextOf({ choices: look.choices, current }),
                },
              });
            }}
          >
            {look.name}: {wordsOf(current)}
          </button>
        );
      })}
    </div>
  );
}
