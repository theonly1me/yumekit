import { clipIdOfKey } from "./changedClips.js";
import {
  useCutOutput,
  useSuggestedKeys,
  useVersionWatch,
} from "./versionWatch.js";

export function SuggestionButtons(props: {
  clipId: string;
  clipName: string;
  onFailure: (message: string) => void;
}) {
  const watch = useVersionWatch();
  const outputId = useCutOutput();
  const key = useSuggestedKeys().find(
    (each) => clipIdOfKey({ key: each, outputId }) === props.clipId,
  );
  if (key === undefined) return undefined;
  return (
    <span className="suggestion-buttons">
      <button
        type="button"
        aria-label={`Keep the change to ${props.clipName}`}
        title="Keep the change"
        onClick={() => {
          watch.keep([key]);
        }}
      >
        ✓
      </button>
      <button
        type="button"
        aria-label={`Reject the change to ${props.clipName}`}
        title="Reject the change"
        onClick={() => {
          watch
            .reject(key)
            .then((failure) => {
              if (failure !== undefined) props.onFailure(failure);
            })
            .catch(() => {
              props.onFailure("The change was not rejected. Try again.");
            });
        }}
      >
        ✕
      </button>
    </span>
  );
}
