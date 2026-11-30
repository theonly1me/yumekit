import type { KeyRequests } from "../tools/requestText.js";
import { KeyNeeded } from "./KeyNeeded.js";
import type { LeadPhase } from "../lead/useLeadMaking.js";
import type { MadeClip } from "./makeClip.js";
import type { ModelChoice } from "./modelChoices.js";
import { priceOf, priceText, type Price } from "./price.js";
import { secondsOf, type SettingValues } from "./settingValues.js";
import "./clipAction.css";

export interface CallProgress {
  done: number;
  total?: number | undefined;
  message?: string | undefined;
}

export type Phase = LeadPhase<MadeClip>;

export interface VideoLimit {
  usedSeconds: number;
  limitSeconds: number;
}

const limitKind = "generated-video-limit-reached";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function readOnText(readOn: string): string {
  const date = new Date(`${readOn}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? readOn : dateFormat.format(date);
}

function summaryOf(options: {
  values: SettingValues;
  modelLabel: string;
}): string {
  const seconds = secondsOf(options.values);
  const resolution = options.values["resolution"];
  const parts = [
    seconds === undefined
      ? ""
      : `${String(seconds)} ${seconds === 1 ? "second" : "seconds"}`,
    typeof resolution === "string" ? `at ${resolution}` : "",
    `with ${options.modelLabel}`,
  ];
  return parts.filter((part) => part !== "").join(" ");
}

function LimitReached(props: { limit: VideoLimit }) {
  const { usedSeconds, limitSeconds } = props.limit;
  return (
    <>
      <p className="clip-price">Over the limit of this project</p>
      <p className="fact">
        This project has used {usedSeconds} of {limitSeconds} seconds of real
        video. Use a shorter clip, or raise the limit in{" "}
        <strong>Settings</strong>, under Limits.
      </p>
    </>
  );
}

function Progress(props: {
  progress: CallProgress | undefined;
  server: string;
  sceneName: string;
}) {
  const { progress } = props;
  const share =
    progress?.total === undefined || progress.total === 0
      ? undefined
      : Math.min(1, progress.done / progress.total);
  return (
    <div className="clip-progress" role="status">
      <span className="clip-progress-track" data-known={share !== undefined}>
        <span
          style={
            share === undefined ? {} : { width: `${String(share * 100)}%` }
          }
        />
      </span>
      <p className="fact">
        {progress?.message ?? `The AI makes the clip with ${props.server}.`}
      </p>
      <p className="fact">
        You can close this. The clip goes into {props.sceneName} when it is
        ready.
      </p>
    </div>
  );
}

export function ClipAction(props: {
  clipCount?: number;
  totalPrice?: Price;
  choice: ModelChoice;
  values: SettingValues;
  limit: VideoLimit;
  phase: Phase;
  missing: string | undefined;
  sceneName: string;
  keyRequests: KeyRequests;
  onMake: () => void;
}) {
  const { choice, values, limit, phase } = props;
  const clipCount = props.clipCount ?? 1;
  const price =
    props.totalPrice ?? priceOf({ model: choice.model, values, clipCount });
  if (!choice.isReady) {
    return (
      <KeyNeeded choice={choice} price={price} requests={props.keyRequests} />
    );
  }
  const failure = phase.kind === "failed" ? phase.failure : undefined;
  if (failure?.kind === limitKind) {
    return (
      <div className="clip-action" role="alert">
        <LimitReached
          limit={{
            usedSeconds: failure.used_seconds ?? limit.usedSeconds,
            limitSeconds: failure.limit_seconds ?? limit.limitSeconds,
          }}
        />
      </div>
    );
  }
  const seconds = secondsOf(values) ?? 0;
  const isOverLimit =
    limit.limitSeconds === 0 ||
    limit.usedSeconds + seconds * clipCount > limit.limitSeconds;
  if (isOverLimit) {
    return (
      <div className="clip-action">
        <LimitReached limit={limit} />
      </div>
    );
  }
  const isMaking = phase.kind === "making";
  const summary = summaryOf({ values, modelLabel: choice.model.label });
  return (
    <div className="clip-action">
      <p className="clip-price">{priceText(price)}</p>
      <p className="fact">
        {clipCount > 1
          ? `${String(clipCount)} clips, one per aspect ratio. `
          : ""}
        {summary}. This project has used {limit.usedSeconds} of{" "}
        {limit.limitSeconds} seconds of real video.
        {price.kind === "about"
          ? ` The price is from ${readOnText(choice.model.read_on)}.`
          : ""}
      </p>
      <div className="clip-make">
        <button
          type="button"
          className="primary"
          disabled={props.missing !== undefined || isMaking}
          onClick={props.onMake}
        >
          {isMaking ? "The AI is making the clip" : "Make the clip"}
        </button>
        <span className="clip-make-price">{priceText(price)}</span>
        {props.missing === undefined ? undefined : (
          <p className="fact clip-missing">{props.missing}</p>
        )}
      </div>
      {isMaking ? (
        <Progress
          progress={phase.progress}
          server={choice.serverLabel}
          sceneName={props.sceneName}
        />
      ) : undefined}
      {failure === undefined ? undefined : (
        <p className="failure" role="alert">
          {failure.message}{" "}
          {failure.hint === undefined ? undefined : (
            <strong>{failure.hint}</strong>
          )}
        </p>
      )}
    </div>
  );
}
