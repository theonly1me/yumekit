import type { ReactNode } from "react";
import { popOf, progressOf, useOverlayTime } from "./overlayTime.js";

export interface ChatMessage {
  from: "person" | "assistant" | "other";
  text: string;
  at: number;
  name?: string;
  charactersPerSecond?: number;
}

const themes = {
  light: {
    page: "#f5f4ef",
    bar: "#ece9e1",
    ink: "#1f1e1d",
    muted: "#8a8476",
    mine: "#e3dfd3",
    theirs: "#ffffff",
    line: "#ddd8cc",
  },
  dark: {
    page: "#141414",
    bar: "#1f1f1f",
    ink: "#f2f2f2",
    muted: "#8e8e8e",
    mine: "#2f6bff",
    theirs: "#262626",
    line: "#2c2c2c",
  },
} as const;

export type ChatTheme = keyof typeof themes;

function typedText(options: { message: ChatMessage; seconds: number }): string {
  const { message } = options;
  if (
    message.from !== "assistant" &&
    message.charactersPerSecond === undefined
  ) {
    return message.text;
  }
  const characters = [...new Intl.Segmenter().segment(message.text)].map(
    (part) => part.segment,
  );
  const count = Math.floor(
    Math.max(0, options.seconds - message.at) *
      (message.charactersPerSecond ?? 45),
  );
  return characters.slice(0, count).join("");
}

function Bubble(props: {
  message: ChatMessage;
  seconds: number;
  unit: number;
  theme: (typeof themes)[ChatTheme];
}): ReactNode {
  const { message, unit, theme } = props;
  const mine = message.from === "person";
  const plain = message.from === "assistant";
  const scale = popOf(
    progressOf({ seconds: props.seconds, at: message.at, lengthSeconds: 0.2 }),
  );
  return (
    <div
      data-chat-from={message.from}
      style={{
        alignSelf: mine ? "flex-end" : "flex-start",
        maxWidth: plain ? "100%" : "78%",
        transform: plain ? "none" : `scale(${String(scale)})`,
        transformOrigin: mine ? "100% 100%" : "0% 100%",
        background: plain ? "transparent" : mine ? theme.mine : theme.theirs,
        color: mine && theme.mine === themes.dark.mine ? "#ffffff" : theme.ink,
        border:
          plain || mine
            ? "none"
            : `${String(0.2 * unit)}px solid ${theme.line}`,
        borderRadius: 4 * unit,
        padding: plain
          ? `0 ${String(unit)}px`
          : `${String(2.4 * unit)}px ${String(3.6 * unit)}px`,
        fontSize: 4.4 * unit,
        lineHeight: 1.45,
        whiteSpace: "pre-wrap",
      }}
    >
      {message.name === undefined ? null : (
        <div
          style={{
            fontSize: 3.2 * unit,
            color: theme.muted,
            marginBottom: unit,
          }}
        >
          {message.name}
        </div>
      )}
      {typedText({ message, seconds: props.seconds })}
    </div>
  );
}

export function ChatScreen(props: {
  title?: string;
  messages: ChatMessage[];
  theme?: ChatTheme;
  size?: number;
}): ReactNode {
  const { seconds, unit: baseUnit } = useOverlayTime();
  const unit = baseUnit * (props.size ?? 1);
  const theme = themes[props.theme ?? "light"];
  const shown = props.messages.filter((message) => seconds >= message.at);
  return (
    <div
      data-overlay="chat-screen"
      style={{
        position: "absolute",
        inset: 0,
        background: theme.page,
        color: theme.ink,
        fontFamily: '"Helvetica Neue", Arial, sans-serif',
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          padding: `${String(14 * unit)}px ${String(5 * unit)}px ${String(3 * unit)}px`,
          background: theme.bar,
          borderBottom: `${String(0.2 * unit)}px solid ${theme.line}`,
          textAlign: "center",
          fontSize: 4.6 * unit,
          fontWeight: 600,
        }}
      >
        {props.title ?? "Chat"}
      </div>
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 3 * unit,
          padding: `${String(5 * unit)}px ${String(4 * unit)}px`,
          overflow: "hidden",
        }}
      >
        {shown.map((...[message, index]) => (
          <Bubble
            key={String(index)}
            message={message}
            seconds={seconds}
            unit={unit}
            theme={theme}
          />
        ))}
      </div>
    </div>
  );
}
