import type { EngineClient } from "../../engine/engineClient.js";
import type { Snapshot } from "../../engine/snapshot.js";
import type { FullSizeView } from "./large/FullSize.js";
import { pickVerdict, type ItemDraft } from "./review/itemDrafts.js";
import type { Picks } from "./review/picks.js";
import type { TakeReview } from "./review/useTakeReview.js";
import { ReviewRow } from "./rows/ReviewRow.js";
import { sectionNames, type ShownItem } from "./shownItems.js";

export interface RowContext {
  client: EngineClient;
  snapshot: Snapshot;
  takeId: string;
  review: TakeReview;
  canMark: boolean;
  draftOf: (itemId: string) => ItemDraft;
  picks: Picks;
  onOpen: (view: FullSizeView) => void;
}

export function TakeRow(props: { context: RowContext; shown: ShownItem }) {
  const { context, shown } = props;
  const { review } = context;
  const itemId = shown.item.id;
  return (
    <ReviewRow
      client={context.client}
      snapshot={context.snapshot}
      shown={shown}
      takeId={context.takeId}
      state={{
        draft: context.draftOf(itemId),
        save: review.saveOf(itemId),
        canMark: context.canMark,
        isLoaded: !context.canMark || review.isLoaded,
        isInUse: context.picks.inUseIds.has(itemId),
      }}
      onChange={(next) => {
        review.change({ itemId, next });
      }}
      onSaveAgain={() => {
        review.saveAgain(itemId);
      }}
      onOpen={context.onOpen}
      onVerdict={(verdict) => {
        if (verdict === "approved" && shown.item.kind === "asset") {
          context.picks.lookRight(itemId);
        } else {
          review.change({ itemId, next: pickVerdict(verdict) });
        }
      }}
    />
  );
}

export function TakeRows(props: {
  context: RowContext;
  items: readonly ShownItem[];
}) {
  const sections = [...new Set(props.items.map((shown) => shown.section))];
  return sections.map((section) => (
    <section
      key={section}
      className="review-section"
      aria-label={sectionNames[section]}
    >
      <h3>{sectionNames[section]}</h3>
      {props.items
        .filter((shown) => shown.section === section)
        .map((shown) => (
          <TakeRow key={shown.item.id} context={props.context} shown={shown} />
        ))}
    </section>
  ));
}
