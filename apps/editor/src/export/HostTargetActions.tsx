import { useState, type ReactNode } from "react";
import { useHostBridge, type HostExportTarget } from "./hostTargets.js";

type UploadState =
  | { kind: "idle" }
  | { kind: "uploading" }
  | { kind: "done"; url: string }
  | { kind: "failed"; message: string; connectUrl?: string | undefined };

function TargetButton(props: {
  target: HostExportTarget;
  folder: "exports" | "renders";
  fileName: string;
  connected: boolean;
  connectUrl: string | undefined;
  onStatusChange: (note: ReactNode) => void;
  onRefresh: () => void;
}) {
  const { target } = props;
  const [state, setState] = useState<UploadState>({ kind: "idle" });

  if (!props.connected && props.connectUrl !== undefined) {
    return (
      <a className="button" href={props.connectUrl}>
        {target.connectLabel}
      </a>
    );
  }
  return (
    <button
      type="button"
      disabled={state.kind === "uploading"}
      onClick={() => {
        setState({ kind: "uploading" });
        props.onStatusChange(undefined);
        target
          .upload({ folder: props.folder, fileName: props.fileName })
          .then((result) => {
            if (result.ok) {
              setState({ kind: "done", url: result.url });
              props.onStatusChange(
                <>
                  Saved to {target.label}.{" "}
                  <a href={result.url} target="_blank" rel="noreferrer">
                    Open file
                  </a>
                </>,
              );
              return;
            }
            setState({
              kind: "failed",
              message: result.message,
              connectUrl: result.connectUrl,
            });
            props.onRefresh();
            props.onStatusChange(
              result.connectUrl === undefined ? (
                result.message
              ) : (
                <>
                  {result.message}{" "}
                  <a href={result.connectUrl}>{target.connectLabel}</a>
                </>
              ),
            );
          })
          .catch((error: unknown) => {
            const message =
              error instanceof Error ? error.message : String(error);
            setState({ kind: "failed", message });
            props.onStatusChange(message);
          });
      }}
    >
      {state.kind === "uploading"
        ? `Saving to ${target.label}...`
        : state.kind === "done"
          ? `Save to ${target.label} again`
          : `Save to ${target.label}`}
    </button>
  );
}

export function HostTargetActions(props: {
  folder: "exports" | "renders";
  fileName: string;
  onNote: (note: ReactNode) => void;
}) {
  const bridge = useHostBridge();
  if (bridge.targets.length === 0) return undefined;
  return (
    <>
      {bridge.targets.map((target) => {
        const status = bridge.statuses.get(target.id);
        return (
          <TargetButton
            key={target.id}
            target={target}
            folder={props.folder}
            fileName={props.fileName}
            connected={status?.connected ?? false}
            connectUrl={status?.connectUrl}
            onStatusChange={props.onNote}
            onRefresh={bridge.refreshStatuses}
          />
        );
      })}
    </>
  );
}
