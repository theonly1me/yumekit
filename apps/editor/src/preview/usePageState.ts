import { useEffect, useState } from "react";
import type { EngineClient } from "../engine/engineClient.js";

type PageState = { outputId: string; changeId: string | undefined } & (
  { kind: "loaded"; pageUrl: string } | { kind: "failed"; message: string }
);

export function usePageState(options: {
  client: EngineClient;
  outputId: string;
  changeId: string | undefined;
}) {
  const { client, outputId, changeId } = options;
  const [page, setPage] = useState<PageState>();

  useEffect(() => {
    let isCurrent = true;
    const shown = { outputId, changeId };
    (changeId === undefined
      ? client.preview(outputId)
      : client.earlierPreview({ outputId, changeId })
    )
      .then((reply) => {
        if (!isCurrent) return;
        setPage(
          reply.ok
            ? { ...shown, kind: "loaded", pageUrl: reply.value.pageUrl }
            : {
                ...shown,
                kind: "failed",
                message:
                  reply.failure.kind === "request-failed"
                    ? reply.failure.message
                    : "The preview did not load.",
              },
        );
      })
      .catch((error: unknown) => {
        setPage({ ...shown, kind: "failed", message: String(error) });
      });
    return () => {
      isCurrent = false;
    };
  }, [client, outputId, changeId]);

  return page?.outputId === outputId && page.changeId === changeId
    ? page
    : undefined;
}
