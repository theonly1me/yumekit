import { useVersionWatch } from "./versionWatch.js";

export function SuggestionButtons(props: {
  clipId: string;
  clipName: string;
  onFailure: (message: string) => void;
}) {
  const watch = useVersionWatch();
  if (!watch.suggestedClipIds.includes(props.clipId)) return undefined;
  return (
    <span className="suggestion-buttons">
      <button
        type="button"
        aria-label={`Keep the change to ${props.clipName}`}
        onClick={() => {
          watch.keep([props.clipId]);
        }}
      >
        Keep
      </button>
      <button
        type="button"
        aria-label={`Reject the change to ${props.clipName}`}
        onClick={() => {
          watch
            .reject(props.clipId)
            .then((failure) => {
              if (failure !== undefined) props.onFailure(failure);
            })
            .catch(() => {
              props.onFailure("The change was not rejected. Try again.");
            });
        }}
      >
        Reject
      </button>
    </span>
  );
}
