import { useState } from "react";
import { useVersionWatch } from "./versionWatch.js";
import "./cut.css";

export function WatchBar() {
  const watch = useVersionWatch();
  const [failure, setFailure] = useState<string>();
  const { watched } = watch;
  if (watched === undefined) return undefined;
  return (
    <div className="watch-bar" role="status">
      <p>You are watching the cut before this change: {watched.summary}</p>
      <button type="button" onClick={watch.stop}>
        Back to the cut
      </button>
      <button
        type="button"
        className="primary"
        onClick={() => {
          watch
            .restore()
            .then(setFailure)
            .catch(() => {
              setFailure("The version was not restored. Try again.");
            });
        }}
      >
        Restore this version
      </button>
      {failure === undefined ? undefined : (
        <p className="change-failure" role="alert">
          {failure}
        </p>
      )}
    </div>
  );
}
