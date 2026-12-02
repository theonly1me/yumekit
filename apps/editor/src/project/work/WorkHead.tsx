import { BoardHead } from "../../board/BoardHead.js";
import type { EngineClient } from "../../engine/engineClient.js";
import type { Snapshot } from "../../engine/snapshot.js";
import { railStepsOf } from "../bar/railSteps.js";
import { shownStepOf, viewOfStep } from "../bar/stepViews.js";
import { takeOfState } from "../foot/moneyAction.js";
import { TakeMenu } from "../takes/TakeMenu.js";
import type { ProjectWork } from "./useProjectWork.js";

export type BoardPlace = "overview" | "shots" | "media";

export function WorkHead(props: {
  client: EngineClient;
  snapshot: Snapshot;
  work: ProjectWork;
  place: BoardPlace;
  onPlace: (place: BoardPlace) => void;
}) {
  const { work } = props;
  const { facts } = work;
  if (props.place === "overview") return <div className="work-head" />;
  return (
    <div className="work-head">
      <BoardHead
        client={props.client}
        work={work}
        hasPlanChapters={props.snapshot.bible.storyPlan?.chapters !== undefined}
        steps={railStepsOf({ ...facts, takes: facts.takes })}
        shownStep={shownStepOf(work.state)}
        onStep={(step) => {
          props.onPlace("shots");
          work.show({ choice: viewOfStep({ facts, step }) });
        }}
        place={props.place}
        onPlace={props.onPlace}
      />
      <TakeMenu
        takes={facts.takes}
        chapters={facts.chapters}
        selected={takeOfState(work.state)?.id}
        onPick={(take) => {
          props.onPlace("shots");
          work.show({
            choice: { kind: "take", takeId: take.id },
            ...(take.chapterId === undefined
              ? {}
              : { chapterId: take.chapterId }),
          });
        }}
      />
    </div>
  );
}
