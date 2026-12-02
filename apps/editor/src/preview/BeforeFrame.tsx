import { useRef } from "react";
import type { EngineClient } from "../engine/engineClient.js";
import type { Output } from "../engine/snapshot.js";
import { useFitScale } from "./useFitScale.js";
import { usePageState } from "./usePageState.js";
import { usePreviewChannel } from "./usePreviewChannel.js";
import type { TextInPlace } from "./useTextInPlace.js";

const noTextEditing: TextInPlace = {
  failure: undefined,
  onEditing: () => undefined,
  save: () => Promise.resolve({ kind: "failed" }),
};

export function BeforeFrame(props: {
  client: EngineClient;
  output: Output;
  frame: number;
  changeId: string;
}) {
  const { output } = props;
  const page = usePageState({
    client: props.client,
    outputId: output.id,
    changeId: props.changeId,
  });
  const pageUrl = page?.kind === "loaded" ? page.pageUrl : undefined;
  const frameElement = useRef<HTMLIFrameElement>(null);
  usePreviewChannel({
    pageUrl,
    frame: props.frame,
    frameElement,
    textInPlace: noTextEditing,
  });
  const { stageRef, scale } = useFitScale(output);
  return (
    <figure className="compare-side">
      <figcaption>Before</figcaption>
      <div
        className="frame-area"
        style={{
          aspectRatio: `${String(output.widthPixels)} / ${String(output.heightPixels)}`,
        }}
        ref={stageRef}
      >
        <div
          className="frame"
          data-earlier="true"
          style={{
            width: output.widthPixels * scale,
            height: output.heightPixels * scale,
          }}
        >
          {pageUrl === undefined ? undefined : (
            <iframe
              ref={frameElement}
              key={pageUrl}
              src={pageUrl}
              title="Preview before the change"
              tabIndex={-1}
              sandbox="allow-scripts allow-same-origin"
              style={{
                width: output.widthPixels,
                height: output.heightPixels,
                transform: `scale(${String(scale)})`,
              }}
            />
          )}
        </div>
      </div>
      {page?.kind === "failed" ? (
        <p className="preview-failure" role="status">
          {page.message}
        </p>
      ) : undefined}
    </figure>
  );
}
