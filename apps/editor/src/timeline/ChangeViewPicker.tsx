import {
  changeViews,
  useVersionWatch,
  type ChangeView,
} from "./versionWatch.js";

const viewNames: Record<ChangeView, string> = {
  highlights: "Highlights",
  compare: "Compare",
  suggestions: "Suggestions",
};

export function ChangeViewPicker() {
  const watch = useVersionWatch();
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
          }}
        >
          {viewNames[view]}
        </button>
      ))}
      {watch.suggestedClipIds.length === 0 ? undefined : (
        <button
          type="button"
          onClick={() => {
            watch.keep(watch.suggestedClipIds);
          }}
        >
          Keep the rest
        </button>
      )}
    </div>
  );
}
