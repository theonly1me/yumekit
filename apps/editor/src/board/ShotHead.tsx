import type { BoardCall } from "./boardCalls.js";
import { InlineText } from "./InlineText.js";
import { shotNameOf, type NumberedShot } from "./shotFacts.js";
import { ShotLook } from "./ShotLook.js";

export function ShotHead(props: { shot: NumberedShot; call: BoardCall }) {
  const { shot, number } = props.shot;
  const isLocked = shot.locked === true;
  return (
    <header className="shot-head">
      <span className="shot-number">{number}</span>
      <InlineText
        as="h3"
        text={shotNameOf(shot)}
        label={`Name of shot ${String(number)}`}
        onSave={(name) => {
          props.call({
            name: "set_shot_name",
            input: { shot_id: shot.id, name: name.slice(0, 60) },
          });
        }}
      />
      {isLocked ? <span className="shot-locked">Locked</span> : undefined}
      <button
        type="button"
        className="shot-lock"
        aria-pressed={isLocked}
        onClick={() => {
          props.call({
            name: "set_shot_lock",
            input: { shot_id: shot.id, locked: !isLocked },
          });
        }}
      >
        {isLocked ? "Unlock" : "Approve and lock"}
      </button>
      <ShotLook shot={props.shot} call={props.call} />
      {shot.purpose === "" ? undefined : (
        <p className="fact shot-purpose">{shot.purpose}</p>
      )}
    </header>
  );
}
