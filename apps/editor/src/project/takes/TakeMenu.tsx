import { isTakeReplaced } from "@yumekit/project/takes";
import type { Chapter, Take } from "./takeTypes.js";
import { stepNames } from "./takeStepNames.js";

function menuLabelOf(options: {
  take: Take;
  takes: readonly Take[];
  index: number;
}): string {
  const { take } = options;
  const label = `Take ${String(take.number)}, ${stepNames[take.step].toLowerCase()}`;
  if (options.index === 0) return `${label} (newest)`;
  return take.state === "sent" || !isTakeReplaced(options)
    ? label
    : `${label} (replaced)`;
}

export function TakeMenu(props: {
  takes: readonly Take[];
  chapters: readonly Chapter[];
  selected: string | undefined;
  onPick: (take: Take) => void;
}) {
  if (props.takes.length === 0) return undefined;
  return (
    <label className="earlier">
      <span className="hidden-label">Earlier takes</span>
      <select
        value={props.selected ?? ""}
        onChange={(event) => {
          const take = props.takes.find(
            (each) => each.id === event.target.value,
          );
          if (take !== undefined) props.onPick(take);
        }}
      >
        {props.selected === undefined ? (
          <option value="" disabled>
            Browse takes
          </option>
        ) : undefined}
        {props.takes.toReversed().map((...[take, index]) => {
          const chapter =
            props.chapters.length > 1
              ? props.chapters.find((each) => each.id === take.chapterId)
              : undefined;
          return (
            <option key={take.id} value={take.id}>
              {menuLabelOf({ take, takes: props.takes, index })}
              {chapter === undefined ? "" : ", " + chapter.title}
            </option>
          );
        })}
      </select>
    </label>
  );
}
