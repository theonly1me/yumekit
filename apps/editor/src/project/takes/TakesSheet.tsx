import type { EngineClient } from "../../engine/engineClient.js";
import type { Snapshot } from "../../engine/snapshot.js";
import { Sheet } from "../../sheets/Sheet.js";
import { NextActionBar } from "../foot/NextActionBar.js";
import { nextActionOf } from "../foot/nextAction.js";
import { takeCostOf } from "../work/projectFacts.js";
import {
  reviewCountTextOf,
  reviewTotalOf,
  waitingTakesOf,
} from "@yumekit/project/takes";
import { newerTakeOf } from "./newerTake.js";
import { useMoneyLeft } from "../foot/useMoneyLeft.js";
import { useTakeReview } from "./review/useTakeReview.js";
import { reviewItemIdsOf } from "./shownItems.js";
import { useTakeSend } from "./useTakeSend.js";
import { TakeMenu } from "./TakeMenu.js";
import { TakeView } from "./TakeView.js";
import type { Take } from "./takeTypes.js";
import { chaptersOf } from "./verdicts.js";

function firstTakeToShow(options: {
  takes: readonly Take[];
  chapterId: string | undefined;
}): Take | undefined {
  const isShown = (take: Take) =>
    options.chapterId === undefined || take.chapterId === options.chapterId;
  return (
    waitingTakesOf(options.takes).findLast(isShown) ??
    options.takes.find((take) => take.state === "open" && isShown(take)) ??
    options.takes.findLast(isShown)
  );
}

function TakeOnSheet(props: {
  client: EngineClient;
  snapshot: Snapshot;
  take: Take;
  onPick: (takeId: string | undefined) => void;
}) {
  const { client, snapshot, take } = props;
  const takes = snapshot.takes ?? [];
  const review = useTakeReview({ client, draftId: take.id });
  const newer = newerTakeOf({ takes, take });
  const money = useMoneyLeft({
    client,
    readyTakeId:
      take.state === "ready" && newer === undefined ? take.id : undefined,
  });
  const sending = useTakeSend({
    client,
    take,
    review,
    itemIds: reviewItemIdsOf({ snapshot, take }),
    money,
    onDone: () => undefined,
  });
  const action = nextActionOf({
    state:
      take.state === "open" ? { kind: "making", take } : { kind: "take", take },
    noteCount: reviewTotalOf(sending.counts),
    countText: reviewCountTextOf(sending.counts),
    newer,
    isStoryApproved: true,
    hasNextChapter: false,
    isLeadRunning: false,
    takeCost: takeCostOf({ take, snapshot }),
    money,
  });
  return (
    <>
      <TakeView
        client={client}
        snapshot={snapshot}
        take={take}
        chapters={chaptersOf(snapshot.bible.storyPlan)}
        review={review}
        progress={undefined}
        onPickTake={props.onPick}
      />
      <NextActionBar
        action={action}
        isBusy={sending.isBusy}
        failure={sending.failure}
        onAction={(id) => {
          if (id === "open-latest") props.onPick(undefined);
          if (id in sending.handlers) {
            const handlers: Record<string, () => void> = sending.handlers;
            handlers[id]?.();
          }
        }}
      />
    </>
  );
}

export function TakesSheet(props: {
  client: EngineClient;
  snapshot: Snapshot;
  takeId: string | undefined;
  chapterId?: string | undefined;
  onPick: (takeId: string | undefined) => void;
  onClose: () => void;
}) {
  const takes = props.snapshot.takes ?? [];
  const take =
    takes.find((candidate) => candidate.id === props.takeId) ??
    firstTakeToShow({ takes, chapterId: props.chapterId });
  return (
    <Sheet titleId="takes-title" onClose={props.onClose}>
      <div className="sheet-body wide takes-sheet">
        <h2 id="takes-title">Takes</h2>
        <TakeMenu
          takes={takes}
          chapters={chaptersOf(props.snapshot.bible.storyPlan)}
          selected={take?.id}
          onPick={(picked) => {
            props.onPick(picked.id);
          }}
        />
        {take === undefined ? (
          <p className="fact lead">
            {props.chapterId === undefined
              ? "No takes yet. Each round of pictures, clips, and the cut that the lead makes shows here."
              : "This chapter has no takes yet. Each round of its pictures, clips, and the cut shows here."}
          </p>
        ) : (
          <TakeOnSheet
            key={take.id}
            client={props.client}
            snapshot={props.snapshot}
            take={take}
            onPick={props.onPick}
          />
        )}
      </div>
    </Sheet>
  );
}
