import { useSceneContext } from "@yumekit/scene";
import type { ReactNode } from "react";
import { useOverlayTime } from "./overlayTime.js";
import { scrollTopOf, type ScrollStop } from "./scrollTop.js";

function percent(value: number): string {
  return `${String(value * 100)}%`;
}

export function PageScroll(props: {
  assetId: string;
  stops: ScrollStop[];
  easeSeconds?: number;
  stickyTopPixels?: number;
  boxAspect?: number;
  background?: string;
  children?: ReactNode;
}): ReactNode {
  const { seconds } = useOverlayTime();
  const { findAsset, output } = useSceneContext();
  const asset = findAsset(props.assetId);
  const imageWidth = asset?.widthPixels;
  const imageHeight = asset?.heightPixels;
  if (
    asset?.kind !== "image" ||
    imageWidth === undefined ||
    imageHeight === undefined
  ) {
    return null;
  }
  const boxAspect = props.boxAspect ?? output.widthPixels / output.heightPixels;
  const top = scrollTopOf({
    stops: props.stops,
    seconds,
    easeSeconds: props.easeSeconds ?? 0.6,
    largestTop: imageHeight - imageWidth / boxAspect,
  });
  const sticky = props.stickyTopPixels ?? 0;
  return (
    <div
      data-overlay="page-scroll"
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background: props.background ?? "#ffffff",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: "100%",
          aspectRatio: `${String(imageWidth)} / ${String(imageHeight)}`,
          transform: `translateY(${percent(-top / imageHeight)})`,
        }}
      >
        <img
          src={asset.url}
          alt=""
          style={{ display: "block", width: "100%", height: "100%" }}
        />
        {props.children}
      </div>
      {sticky > 0 ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: "100%",
            aspectRatio: `${String(imageWidth)} / ${String(sticky)}`,
            overflow: "hidden",
          }}
        >
          <img
            src={asset.url}
            alt=""
            style={{ display: "block", width: "100%" }}
          />
        </div>
      ) : null}
    </div>
  );
}
