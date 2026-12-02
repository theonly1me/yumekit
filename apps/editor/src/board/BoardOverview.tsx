import type { EngineClient } from "../engine/engineClient.js";
import type { Snapshot } from "../engine/snapshot.js";
import { useAssetUrl } from "../makeClip/useAssetUrl.js";
import type { Chapter, Take } from "../project/takes/takeTypes.js";
import { takesOfChapter } from "../project/takes/verdicts.js";
import { newestPictureOf, shotsOfChapter } from "./shotFacts.js";

function chapterStateOf(takes: readonly Take[]): string {
  const newest = takes.at(-1);
  if (newest === undefined) return "Not started";
  if (newest.state === "open") return "The lead is at work";
  if (newest.state === "ready") return "Waits for your review";
  return "Reviewed";
}

function ShotThumb(props: {
  client: EngineClient;
  assetId: string | undefined;
}) {
  const url = useAssetUrl({ client: props.client, assetId: props.assetId });
  return url === undefined ? (
    <span className="shot-thumb" aria-hidden="true" />
  ) : (
    <img className="shot-thumb" src={url} alt="" />
  );
}

export function BoardOverview(props: {
  client: EngineClient;
  snapshot: Snapshot;
  chapters: Chapter[];
  takes: Take[];
  onOpen: (chapterId: string) => void;
}) {
  const { snapshot } = props;
  return (
    <section className="board-overview" aria-label="Chapters">
      <h2>
        {props.chapters.length}{" "}
        {props.chapters.length === 1 ? "chapter" : "chapters"}
      </h2>
      <ol className="chapter-cards">
        {props.chapters.map((...[chapter, index]) => {
          const shots = shotsOfChapter({ snapshot, chapter });
          return (
            <li key={chapter.id}>
              <button
                type="button"
                className="chapter-card"
                aria-label={`Open chapter ${String(index + 1)}, ${chapter.title}`}
                onClick={() => {
                  props.onOpen(chapter.id);
                }}
              >
                <span className="chapter-number">Chapter {index + 1}</span>
                <strong>{chapter.title}</strong>
                <span className="fact">
                  {shots.length} {shots.length === 1 ? "shot" : "shots"}.{" "}
                  {chapterStateOf(
                    takesOfChapter({
                      takes: props.takes,
                      chapterId: chapter.id,
                    }),
                  )}
                </span>
                <span className="chapter-thumbs">
                  {shots.slice(0, 6).map(({ shot }) => (
                    <ShotThumb
                      key={shot.id}
                      client={props.client}
                      assetId={
                        newestPictureOf({ snapshot, shotId: shot.id })?.id
                      }
                    />
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
