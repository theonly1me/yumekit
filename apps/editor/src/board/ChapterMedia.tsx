import { useState } from "react";
import type { EngineClient } from "../engine/engineClient.js";
import type { Asset, Snapshot } from "../engine/snapshot.js";
import { useAssetUrl } from "../makeClip/useAssetUrl.js";
import type { Chapter } from "../project/takes/takeTypes.js";
import { boardCallOf, type BoardCall } from "./boardCalls.js";
import { shotIdOfAsset, shotNameOf, shotsOfChapter } from "./shotFacts.js";

const kindNames: Record<Asset["kind"], string> = {
  image: "Picture",
  video: "Clip",
  audio: "Sound",
  font: "Font",
};

function pictureIdOf(asset: Asset): string | undefined {
  if (asset.kind === "image") return asset.id;
  if (asset.kind !== "video" || asset.source.kind !== "tool") return undefined;
  const firstFrame = asset.source.input["first_frame_asset_id"];
  return typeof firstFrame === "string" ? firstFrame : undefined;
}

function MediaRow(props: {
  client: EngineClient;
  asset: Asset;
  call: BoardCall;
}) {
  const { asset } = props;
  const url = useAssetUrl({
    client: props.client,
    assetId: pictureIdOf(asset),
  });
  const isDiscarded = asset.discarded === true;
  return (
    <li className="media-row" data-discarded={isDiscarded}>
      {url === undefined ? (
        <span className="shot-thumb media-kind">{asset.kind}</span>
      ) : (
        <img className="shot-thumb" src={url} alt="" />
      )}
      <span className="media-name">
        {asset.label ?? asset.id}
        <em> · {kindNames[asset.kind]}</em>
        {asset.draft === true ? <em> · Draft</em> : undefined}
        {isDiscarded ? <em> · Discarded</em> : undefined}
      </span>
      <button
        type="button"
        onClick={() => {
          props.call({
            name: "discard_asset",
            input: { asset_id: asset.id, discarded: !isDiscarded },
          });
        }}
      >
        {isDiscarded ? "Restore" : "Discard"}
      </button>
    </li>
  );
}

export function ChapterMedia(props: {
  client: EngineClient;
  snapshot: Snapshot;
  chapter: Chapter | undefined;
  isFirst: boolean;
}) {
  const { snapshot } = props;
  const [failure, setFailure] = useState<string>();
  const call = boardCallOf({ client: props.client, onFailure: setFailure });
  const shots = shotsOfChapter({ snapshot, chapter: props.chapter });
  const newestFirst = snapshot.assets.toReversed();
  const groups = [
    ...shots.map(({ shot, number }) => ({
      key: shot.id,
      name: `${String(number)}. ${shotNameOf(shot)}`,
      assets: newestFirst.filter((asset) => shotIdOfAsset(asset) === shot.id),
    })),
    ...(props.isFirst
      ? [
          {
            key: "film",
            name: "For the whole film",
            assets: newestFirst.filter(
              (asset) =>
                shotIdOfAsset(asset) === undefined && asset.kind !== "font",
            ),
          },
        ]
      : []),
  ].filter((group) => group.assets.length > 0);
  const discarded = groups
    .flatMap((group) => group.assets)
    .filter((asset) => asset.discarded === true);
  return (
    <section className="chapter-media" aria-label="Media of the chapter">
      <div className="media-bar">
        <p className="fact">
          Every picture, clip, and sound of this chapter, newest first.
        </p>
        <button
          type="button"
          disabled={discarded.length === 0}
          onClick={() => {
            for (const asset of discarded) {
              call({ name: "remove_asset", input: { asset_id: asset.id } });
            }
          }}
        >
          Empty discarded
        </button>
      </div>
      {failure === undefined ? undefined : (
        <p className="change-failure" role="alert">
          {failure}
        </p>
      )}
      {groups.length === 0 ? (
        <p className="fact">This chapter has no media yet.</p>
      ) : (
        groups.map((group) => (
          <section key={group.key} aria-label={group.name}>
            <h3>{group.name}</h3>
            <ul className="media-list">
              {group.assets.map((asset) => (
                <MediaRow
                  key={asset.id}
                  client={props.client}
                  asset={asset}
                  call={call}
                />
              ))}
            </ul>
          </section>
        ))
      )}
    </section>
  );
}
