import {
  changeViews,
  useSuggestedKeys,
  useVersionWatch,
  type ChangeView,
} from "./versionWatch.js";

const viewNames: Record<ChangeView, string> = {
  highlights: "Highlights",
  compare: "Compare",
  suggestions: "Suggestions",
};

export function ChangeViewPicker(props: { onCompare: () => void }) {
  const watch = useVersionWatch();
  const suggestedKeys = useSuggestedKeys();
  return (
    <div
      className="change-view-picker"
      role="group"
      aria-label="Show the lead's changes as"
    >
      <span className="fact">Show the lead's changes as</span>
      {changeViews.map((view) => (
        <button
          key={view}
          type="button"
          aria-pressed={watch.view === view}
          onClick={() => {
            watch.setView(view);
            if (view === "compare") props.onCompare();
          }}
        >
          {viewNames[view]}
        </button>
      ))}
      {suggestedKeys.length === 0 ? undefined : (
        <button
          type="button"
          onClick={() => {
            watch.keep(suggestedKeys);
          }}
        >
          Keep the rest
        </button>
      )}
    </div>
  );
}
