import { change, notify, studio } from "../store.js";

const stepTime = 650;

export function leadSays(text) {
  studio.chat.push({ from: "lead", text });
}

export function runLead(options) {
  const { label, steps, price = 0, onStep, onDone } = options;
  if (studio.activity !== undefined) {
    leadSays(
      "I am still on the last request. I start this one when it is done.",
    );
    notify();
    return;
  }
  const activity = {
    label,
    steps: steps.map((text) => ({ text, done: false })),
    open: false,
  };
  studio.activity = activity;
  notify();
  const advance = (index) => {
    if (studio.activity !== activity) return;
    const step = activity.steps[index];
    if (step === undefined) {
      studio.spend.used += price;
      studio.activity = undefined;
      onDone();
      notify();
      return;
    }
    step.done = true;
    onStep?.(index);
    notify();
    setTimeout(() => advance(index + 1), stepTime);
  };
  setTimeout(() => advance(0), stepTime);
}

export function askToSpend(options) {
  const { text, price, onYes } = options;
  const left = studio.spend.limit - studio.spend.used;
  change({
    confirm: {
      kind: "spend",
      title: text,
      body:
        price > left
          ? `This costs more than the $${left.toFixed(2)} left in this project. Raise the limit in Settings first.`
          : `About $${price.toFixed(2)}. $${left.toFixed(2)} is left in this project.`,
      yes: price > left ? undefined : "Go ahead",
      onYes,
    },
  });
}

export function stopLead() {
  if (studio.activity === undefined) return;
  leadSays(
    `I stopped: ${studio.activity.label.toLowerCase()}. Nothing that finished is lost.`,
  );
  change({ activity: undefined });
}
