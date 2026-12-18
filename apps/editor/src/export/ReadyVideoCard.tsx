import { useEffect, useRef, useState, type ReactNode } from "react";
import type { EngineClient } from "../engine/engineClient.js";
import { sizeTextOf } from "./done/exportWords.js";
import { HostTargetActions } from "./HostTargetActions.js";
import { useFileLink } from "./useVideoFiles.js";
import type { ListedVideoFile } from "./videoFileSchemas.js";
import "./readyVideoCard.css";

export function ReadyVideoCard(props: {
  client: EngineClient;
  files: readonly ListedVideoFile[];
  newVideoTick: number;
  onOpenCut?: (() => void) | undefined;
}) {
  const [selectedName, setSelectedName] = useState<string>();
  const [note, setNote] = useState<ReactNode>();
  const cardRef = useRef<HTMLElement>(null);

  const active =
    props.files.find((file) => file.fileName === selectedName) ??
    props.files[0];

  const link = useFileLink({
    client: props.client,
    folder: active?.folder,
    fileName: active?.fileName,
    version: active?.modifiedAt,
  });

  useEffect(() => {
    if (props.newVideoTick === 0) return;
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [props.newVideoTick]);

  if (active === undefined) return undefined;

  return (
    <section
      ref={cardRef}
      className="ready-video-card"
      aria-label="Ready video"
    >
      <div className="ready-video-head">
        <h2>Your video is ready</h2>
        <span className="ready-video-meta">
          {active.fileName} · {sizeTextOf(active.bytes)}
        </span>
      </div>
      {props.files.length > 1 ? (
        <div className="ready-video-tabs" role="group" aria-label="Video files">
          {props.files.map((file) => (
            <button
              key={`${file.folder}/${file.fileName}`}
              type="button"
              aria-pressed={file.fileName === active.fileName}
              onClick={() => {
                setSelectedName(file.fileName);
                setNote(undefined);
              }}
            >
              {file.fileName}
            </button>
          ))}
        </div>
      ) : undefined}
      <div className="ready-video-stage">
        {link === undefined ? (
          <p className="fact">Loading video...</p>
        ) : (
          <video
            key={link.stream_url}
            src={link.stream_url}
            controls
            playsInline
            preload="metadata"
          />
        )}
      </div>
      <div className="ready-video-actions">
        {link === undefined ? undefined : (
          <a
            className="button primary"
            href={link.download_url}
            download={active.fileName}
          >
            Download
          </a>
        )}
        <HostTargetActions
          folder={active.folder}
          fileName={active.fileName}
          onNote={setNote}
        />
        {props.onOpenCut === undefined ? undefined : (
          <button type="button" onClick={props.onOpenCut}>
            Edit in Cut
          </button>
        )}
      </div>
      {note === undefined ? undefined : (
        <p className="fact ready-video-note" role="status">
          {note}
        </p>
      )}
    </section>
  );
}
