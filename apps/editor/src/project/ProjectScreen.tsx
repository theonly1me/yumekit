import { ChatPanel } from "../chat/ChatPanel.js";
import { assetUploadOf, usePendingFiles } from "../chat/files/index.js";
import type { Chat } from "../chat/useChat.js";
import { useChatBox } from "../chat/useChatBox.js";
import { useRunningWork } from "../chat/running/useRunningWork.js";
import type { EngineClient } from "../engine/engineClient.js";
import type { Snapshot } from "../engine/snapshot.js";
import { ReadyVideoCard } from "../export/ReadyVideoCard.js";
import { useExportSheet, type SceneToShow } from "../export/useExportSheet.js";
import { useVideoFiles } from "../export/useVideoFiles.js";
import { useSettingsSheet } from "../settings/useSettingsSheet.js";
import { ChatEdge } from "../side/ChatEdge.js";
import { ProjectBar } from "./bar/ProjectBar.js";
import { MoneyFoot, openMoneyOf } from "./foot/MoneyFoot.js";
import { NextActionBar } from "./foot/NextActionBar.js";
import { ReadyLines } from "./ready/ReadyLines.js";
import { useProjectWork } from "./work/useProjectWork.js";
import { WorkBody } from "./work/WorkBody.js";
import { WorkHead, type BoardPlace } from "./work/WorkHead.js";
import { ChapterMedia } from "../board/ChapterMedia.js";
import { BoardOverview } from "../board/BoardOverview.js";
import { boardCallOf } from "../board/boardCalls.js";
import { useState } from "react";
import "../side/chatEdge.css";
import "./project.css";

export function ProjectScreen(props: {
  chat: Chat;
  client: EngineClient;
  snapshot: Snapshot;
  projectFolder: string;
  startFailure: string | undefined;
  onEditByHand: (scene?: SceneToShow) => void;
}) {
  const { chat, client, snapshot } = props;
  const box = useChatBox();
  const files = usePendingFiles({
    upload: assetUploadOf(client),
    onText: box.appendFileText,
  });
  const running = useRunningWork(client);
  const videoFiles = useVideoFiles(client);
  const exporting = useExportSheet({
    client,
    snapshot,
    projectFolder: props.projectFolder,
    entries: chat.entries,
    onShowScene: props.onEditByHand,
  });
  const settings = useSettingsSheet({
    client,
    chat,
    snapshot,
    projectFolder: props.projectFolder,
    videoStyle: snapshot.project.videoStyle ?? "graphics",
    look: snapshot.project.look ?? "paper",
  });
  const work = useProjectWork({
    client,
    snapshot,
    chat,
    startFailure: props.startFailure,
    onExport: exporting.open,
  });
  const { facts } = work;
  const [place, setPlace] = useState<BoardPlace>("shots");
  const renameFilm = boardCallOf({ client, onFailure: () => undefined });
  const money = openMoneyOf(chat.entries);
  const sheet = [exporting, settings].find((each) => each.isOpen)?.sheet;
  return (
    <div className="project-screen">
      <div className="project" inert={sheet !== undefined}>
        <ProjectBar
          projectName={snapshot.project.name}
          exportLabel={exporting.label}
          onRename={(name) => {
            renameFilm({ name: "set_project_name", input: { name } });
          }}
          onBoard={() => {
            setPlace("overview");
          }}
          onCut={() => {
            props.onEditByHand();
          }}
          onExport={exporting.open}
          onSettings={() => {
            settings.open(undefined);
          }}
        />
        <main className="work" data-view={work.state.kind}>
          <WorkHead
            client={client}
            snapshot={snapshot}
            work={work}
            place={place}
            onPlace={setPlace}
          />
          <div className="work-body">
            {videoFiles.uniqueFiles.length > 0 ? (
              <ReadyVideoCard
                client={client}
                files={videoFiles.uniqueFiles}
                newVideoTick={videoFiles.newVideoTick}
                onOpenCut={() => {
                  props.onEditByHand();
                }}
              />
            ) : undefined}
            {place === "overview" ? (
              <BoardOverview
                client={client}
                snapshot={snapshot}
                chapters={facts.chapters}
                takes={facts.takes}
                onOpen={(chapterId) => {
                  setPlace("shots");
                  work.show({ choice: { kind: "auto" }, chapterId });
                }}
              />
            ) : place === "media" ? (
              <ChapterMedia
                client={client}
                snapshot={snapshot}
                chapter={facts.chapters[facts.chapterIndex]}
                isFirst={facts.chapterIndex === 0}
              />
            ) : work.state.kind === "empty" &&
              videoFiles.uniqueFiles.length > 0 ? undefined : (
              <WorkBody
                client={client}
                snapshot={snapshot}
                work={work}
                running={running}
                exports={exporting.exports}
              />
            )}
          </div>
          {money !== undefined ? (
            <MoneyFoot
              entry={money}
              onChoose={(choice) =>
                chat.chooseMoney({ entryId: money.id, choice })
              }
            />
          ) : place === "shots" &&
            !(
              work.state.kind === "empty" && videoFiles.uniqueFiles.length > 0
            ) ? (
            <NextActionBar
              action={work.action}
              isBusy={work.isBusy}
              failure={work.failure}
              onAction={work.act}
            />
          ) : undefined}
        </main>
        <aside className="project-chat" aria-label="Chat with the lead">
          <ChatEdge />
          <ChatPanel
            chat={chat}
            box={box}
            files={files}
            chip={undefined}
            isHidden={false}
            sceneNumberOf={() => undefined}
            onOpenAiSettings={() => {
              settings.open(undefined);
            }}
            runningWork={[]}
            isMoneyElsewhere={money !== undefined}
            afterHistory={
              <ReadyLines
                takes={facts.takes}
                chapters={facts.chapters}
                onOpen={(takeId) => {
                  const take = facts.takes.find((each) => each.id === takeId);
                  work.show({
                    choice: { kind: "take", takeId },
                    ...(take?.chapterId === undefined
                      ? {}
                      : { chapterId: take.chapterId }),
                  });
                }}
              />
            }
          />
        </aside>
      </div>
      {sheet}
    </div>
  );
}
