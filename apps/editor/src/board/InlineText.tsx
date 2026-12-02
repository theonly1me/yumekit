import { createElement, type FocusEvent, type KeyboardEvent } from "react";

export function InlineText(props: {
  as: "h1" | "h2" | "h3" | "p" | "span";
  text: string;
  label: string;
  className?: string;
  isOff?: boolean;
  onSave: (text: string) => void;
}) {
  const save = (event: FocusEvent<HTMLElement>) => {
    const element = event.currentTarget;
    const typed = element.textContent.replace(/\s+/g, " ").trim();
    if (typed === "") {
      element.textContent = props.text;
      return;
    }
    if (typed !== props.text) props.onSave(typed);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    }
    if (event.key === "Escape") {
      event.currentTarget.textContent = props.text;
      event.currentTarget.blur();
    }
  };
  const isOn = props.isOff !== true;
  return createElement(
    props.as,
    {
      key: props.text,
      className: ["inline-text", props.className].filter(Boolean).join(" "),
      contentEditable: isOn ? "plaintext-only" : undefined,
      suppressContentEditableWarning: true,
      role: isOn ? "textbox" : undefined,
      "aria-label": props.label,
      onBlur: isOn ? save : undefined,
      onKeyDown: isOn ? onKeyDown : undefined,
    },
    props.text,
  );
}
