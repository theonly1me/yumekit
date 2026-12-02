import { useState } from "react";
import {
  TakeRow,
  TakeRows,
  type RowContext,
} from "../project/takes/TakeRows.js";
import type { ShownItem } from "../project/takes/shownItems.js";
import { boardCallOf } from "./boardCalls.js";
import { ShotHead } from "./ShotHead.js";
import { groupedByShot, type NumberedShot } from "./shotFacts.js";
import "./board.css";

const versionGroups = [
  { kind: "video", name: "Clips" },
  { kind: "image", name: "Pictures" },
] as const;

export function ShotRows(props: {
  context: RowContext;
  shots: readonly NumberedShot[];
  items: readonly ShownItem[];
}) {
  const [failure, setFailure] = useState<string>();
  const call = boardCallOf({
    client: props.context.client,
    onFailure: setFailure,
  });
  const { groups, rest } = groupedByShot({
    shots: props.shots,
    items: props.items,
  });
  return (
    <>
      {failure === undefined ? undefined : (
        <p className="change-failure" role="alert">
          {failure}
        </p>
      )}
      {groups.map(({ shot, items }) => (
        <section
          key={shot.shot.id}
          className="shot-versions"
          aria-label={`Shot ${String(shot.number)}`}
        >
          <ShotHead shot={shot} call={call} />
          {versionGroups.map((group) => {
            const shown = items.filter(
              (item) => (item.asset?.kind ?? "image") === group.kind,
            );
            if (shown.length === 0) return undefined;
            return (
              <div key={group.kind} className="version-group">
                <h4>
                  {group.name}, {shown.length}{" "}
                  {shown.length === 1 ? "version" : "versions"}
                </h4>
                {shown.map((each) => (
                  <TakeRow
                    key={each.item.id}
                    context={props.context}
                    shown={each}
                  />
                ))}
              </div>
            );
          })}
        </section>
      ))}
      {rest.length === 0 ? undefined : (
        <TakeRows context={props.context} items={rest} />
      )}
    </>
  );
}
