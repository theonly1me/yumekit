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
import "./boardPhone.css";

const versionGroups = [
  {
    name: "Finals",
    has: (shown: ShownItem) =>
      shown.asset?.kind === "video" && shown.asset.draft !== true,
  },
  {
    name: "Draft clips",
    has: (shown: ShownItem) =>
      shown.asset?.kind === "video" && shown.asset.draft === true,
  },
  {
    name: "Pictures",
    has: (shown: ShownItem) => (shown.asset?.kind ?? "image") === "image",
  },
];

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
    items: props.items.filter((shown) => shown.asset?.discarded !== true),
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
            const shown = items.filter(group.has);
            if (shown.length === 0) return undefined;
            return (
              <div key={group.name} className="version-group">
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
