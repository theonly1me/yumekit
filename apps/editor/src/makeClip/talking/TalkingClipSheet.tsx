import { useState } from "react";
import type { EngineClient } from "../../engine/engineClient.js";
import type { Output, SceneClip, Snapshot } from "../../engine/snapshot.js";
import { useLeadMaking } from "../../lead/useLeadMaking.js";
import { Sheet } from "../../sheets/Sheet.js";
import {
  currentModelOf,
  useMediaChoices,
} from "../../settings/services/index.js";
import { useMediaServers } from "../../tools/useMediaServers.js";
import {
  groupOutputsByShape,
  outputsHoldingClip,
  sceneNumberOf,
} from "../clipOutputs.js";
import { clipVariantsRequest } from "../clipVariants.js";
import { speakerPictures } from "./speakerPictures.js";
import {
  pickedChoiceOf,
  firstChoiceOf,
  modelChoicesOf,
} from "../modelChoices.js";
import type { MadeClip } from "../makeClip.js";
import { MadeClipResult } from "../MadeClipResult.js";
import { talkingRequestOf } from "./makeTalkingClip.js";
import { TalkingClipForm } from "./TalkingClipForm.js";
import { sceneVoiceOf, speakersOf } from "./talkingFacts.js";
import { useTalkingChoice } from "./useTalkingChoice.js";
import "../makeClip.css";
import "./talking.css";
import { sceneNameById } from "../../names/index.js";

export function TalkingClipSheet(props: {
  client: EngineClient;
  snapshot: Snapshot;
  output: Output;
  clip: SceneClip;
  onClose: () => void;
  onPlaced: (made: MadeClip) => void;
  onRecordVoice: (clipId: string) => void;
}) {
  const { client, snapshot, output } = props;
  const media = useMediaServers(client);
  const mediaChoices = useMediaChoices(client);
  const [target, setTarget] = useState(props.clip);
  const [speakerKey, setSpeakerKey] = useState<string>();
  const making = useLeadMaking<MadeClip>({ client, onFinished: media.reload });
  const { phase } = making;
  const scene = snapshot.scenes.find((each) => each.id === target.sceneId);
  const speakers = scene === undefined ? [] : speakersOf({ snapshot, scene });
  const [firstSpeaker] = speakers;
  const speaker =
    speakers.find((each) => each.key === speakerKey) ?? firstSpeaker;
  const voice = sceneVoiceOf({ snapshot, output, clip: target });
  const groups = groupOutputsByShape(
    outputsHoldingClip({ snapshot, clipId: target.id, currentOutput: output }),
  );
  const pictures = speakerPictures({ groups, speaker, snapshot });
  const missingPictures = pictures.filter(
    (item) => item.picture === undefined,
  ).length;
  const imageChoices =
    media.state.kind === "ready"
      ? modelChoicesOf({
          servers: media.state.servers,
          capability: "image",
        }).filter(
          (item) =>
            item.isReady && item.model.accepts?.includes("reference_images"),
        )
      : [];
  const imageChoice =
    pickedChoiceOf({
      choices: imageChoices,
      picked: currentModelOf({ state: mediaChoices.state, kind: "image" }),
    }) ?? firstChoiceOf(imageChoices);
  const missingSource =
    missingPictures > 0 &&
    (speaker?.kind === "video" || imageChoice === undefined)
      ? "Make a version of the speaker for each output shape before making the talking clip."
      : undefined;
  const talkingChoice = useTalkingChoice({
    servers: media.state.kind === "ready" ? media.state.servers : undefined,
    clipCount: groups.length,
    pictureCount: missingPictures,
    imageChoice,
    kind: speaker?.kind ?? "image",
    seconds: voice === undefined ? 0 : voice.leadSeconds + voice.lengthSeconds,
    pickedModel: currentModelOf({
      state: mediaChoices.state,
      kind: "talking-clip",
    }),
  });
  const sceneTitle = sceneNameById({
    sceneId: target.sceneId,
    scenes: snapshot.scenes,
    assets: snapshot.assets,
    shots: snapshot.bible.storyPlan?.shots,
  });
  const number = sceneNumberOf({ snapshot, output, clipId: target.id });
  const sceneName =
    number === undefined ? sceneTitle : `scene ${String(number)}`;

  const make = () => {
    const { choice, values } = talkingChoice;
    if (choice === undefined || speaker === undefined || voice === undefined) {
      return;
    }
    if (phase.kind === "making") return;
    if (missingSource !== undefined) return;
    const variants = Array.from(
      pictures.entries(),
      ([index, { picture, outputs }]) => ({
        outputs,
        ...talkingRequestOf({
          choice,
          values,
          speaker,
          voice,
          outputs,
          index,
          picture,
          imageChoice,
          clip: target,
          assets: snapshot.assets,
        }),
      }),
    );
    making.make(clipVariantsRequest({ variants, clip: target }));
  };

  return (
    <Sheet titleId="make-clip-title" onClose={props.onClose}>
      <div className="sheet-body wide">
        <h2 id="make-clip-title">Make a real video clip</h2>
        {phase.kind === "made" ? (
          <MadeClipResult
            client={client}
            made={phase.made}
            sceneTitle={sceneTitle}
            onBack={() => {
              props.onPlaced(phase.made);
            }}
            onAnother={() => {
              setTarget({
                ...target,
                id: phase.made.sceneClipId,
                sceneId: `video-${phase.made.assetId}`,
              });
              making.reset();
            }}
          />
        ) : speaker === undefined ? (
          <p className="fact lead">
            Add a person with a picture in Cast, or give this scene a picture.
            Then a talking model can make the person speak.
          </p>
        ) : (
          <TalkingClipForm
            client={client}
            sceneName={sceneName}
            sceneTitle={sceneTitle}
            speakers={speakers}
            speaker={speaker}
            onSpeaker={(key) => {
              if (phase.kind === "failed") making.reset();
              setSpeakerKey(key);
            }}
            voice={voice}
            onRecordVoice={() => {
              props.onRecordVoice(target.id);
            }}
            media={media.state}
            keyRequests={media.requests}
            talkingChoice={talkingChoice}
            phase={phase}
            leadMissing={
              missingSource ??
              (making.readiness.kind === "missing"
                ? making.readiness.message
                : undefined)
            }
            onMake={make}
          />
        )}
      </div>
    </Sheet>
  );
}
