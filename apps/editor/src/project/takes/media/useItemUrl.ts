import { useEffect, useState } from "react";
import type { EngineClient } from "../../../engine/engineClient.js";
import { useAssetUrl } from "../../../makeClip/useAssetUrl.js";
import type { TakeItem } from "../takeTypes.js";

const rendersPrefix = "renders/";

function renderNameOf(file: string): string {
  return file.startsWith(rendersPrefix)
    ? file.slice(rendersPrefix.length)
    : file;
}

function useRenderLink(options: {
  client: EngineClient;
  file: string | undefined;
  version: string;
}): { streamUrl: string; downloadUrl: string; fileName: string } | undefined {
  const { client, file, version } = options;
  const [loaded, setLoaded] = useState<{
    file: string;
    streamUrl: string;
    downloadUrl: string;
    fileName: string;
  }>();

  useEffect(() => {
    if (file === undefined) return;
    let isCurrent = true;
    const name = renderNameOf(file);
    client
      .fileLink({ folder: "renders", fileName: name })
      .then((reply) => {
        if (!isCurrent || !reply.ok) return;
        setLoaded({
          file,
          streamUrl: reply.value.stream_url,
          downloadUrl: reply.value.download_url,
          fileName: name.split("/").pop() ?? name,
        });
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [client, file, version]);

  return loaded !== undefined && loaded.file === file ? loaded : undefined;
}

export function useItemUrl(options: {
  client: EngineClient;
  item: TakeItem;
  takeId: string;
}): string | undefined {
  const { client, item } = options;
  const assetUrl = useAssetUrl({
    client,
    assetId: item.kind === "asset" ? item.id : undefined,
  });
  const renderLink = useRenderLink({
    client,
    file: item.kind === "cut" ? item.file : undefined,
    version: options.takeId,
  });
  return item.kind === "asset" ? assetUrl : renderLink?.streamUrl;
}

export function useCutDownload(options: {
  client: EngineClient;
  item: TakeItem;
  takeId: string;
}): { downloadUrl: string; fileName: string } | undefined {
  const renderLink = useRenderLink({
    client: options.client,
    file: options.item.kind === "cut" ? options.item.file : undefined,
    version: options.takeId,
  });
  return renderLink === undefined
    ? undefined
    : { downloadUrl: renderLink.downloadUrl, fileName: renderLink.fileName };
}
