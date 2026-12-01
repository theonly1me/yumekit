import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ClientFailure, EngineClient } from "../engine/engineClient.js";
import { useEngineEvents } from "../engine/useEngineEvents.js";
import { failureTextOf } from "../tools/requestText.js";
import { hasRunningAnswer, withEntry } from "./chatEntries.js";
import { chatRequestsOf, type AskInput } from "./chatRequests.js";
import type { PermissionAnswer } from "./permissions/permissionSchemas.js";
import type {
  AnswerEntry,
  ChatAgent,
  ChatEntry,
  MoneyChoice,
} from "./chatSchemas.js";

export type Chat = ReturnType<typeof useChat>;

export interface StartFailure {
  kind: string;
  message: string;
  retry: AskInput;
}

function startFailureOf(options: {
  failure: ClientFailure;
  retry: AskInput;
}): StartFailure {
  const { failure, retry } = options;
  return {
    kind: failure.kind === "request-failed" ? (failure.engineKind ?? "") : "",
    message: failureTextOf(failure),
    retry,
  };
}

export function useChat(client: EngineClient) {
  const requests = useMemo(() => chatRequestsOf(client), [client]);
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [agent, setAgent] = useState<ChatAgent | null>();
  const [pendingAgent, setPendingAgent] = useState<string>();
  const agentRevision = useRef(0);
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [isWaiting, setWaiting] = useState(false);
  const [startFailure, setStartFailure] = useState<StartFailure>();
  const [announcement, setAnnouncement] = useState("");

  const entriesDuringLoads = useRef(new Set<ChatEntry[]>());
  const asks = useRef({ started: 0, answered: 0 });

  const reload = useCallback(() => {
    const revision = agentRevision.current;
    const changedDuringLoad: ChatEntry[] = [];
    const asksBeforeLoad = { ...asks.current };
    entriesDuringLoads.current.add(changedDuringLoad);
    requests
      .view()
      .finally(() => {
        entriesDuringLoads.current.delete(changedDuringLoad);
      })
      .then(
        (view) => {
          if (!view.ok) return;
          let loaded = view.value.entries;
          for (const entry of changedDuringLoad) {
            loaded = withEntry({ entries: loaded, entry });
          }
          setEntries(loaded);
          if (agentRevision.current === revision) setAgent(view.value.agent);
          const mayMissAnAsk =
            asksBeforeLoad.started !== asksBeforeLoad.answered ||
            asks.current.started !== asksBeforeLoad.started;
          if (!mayMissAnAsk) setWaiting(false);
        },
        () => undefined,
      );
  }, [requests]);

  useEffect(reload, [reload]);

  useEngineEvents({
    client,
    onEvent: (event) => {
      if (event.type === "connection-opened") reload();
      if (event.type === "chat-text") {
        setTexts((current) => ({ ...current, [event.id]: event.text }));
      }
      if (event.type !== "chat-changed") return;
      const { entry } = event;
      for (const changed of entriesDuringLoads.current) changed.push(entry);
      setEntries((current) => withEntry({ entries: current, entry }));
      if (entry.kind !== "answer") return;
      setWaiting(false);
      if (entry.state === "done")
        setAnnouncement(
          entry.text.slice(entry.progressTextLength ?? 0).trimStart(),
        );
    },
  });

  const send = useCallback(
    async (input: AskInput): Promise<boolean> => {
      asks.current.started += 1;
      setWaiting(true);
      setStartFailure(undefined);
      const asked = await requests.ask(input).finally(() => {
        asks.current.answered += 1;
      });
      if (!asked.ok) {
        setWaiting(false);
        setStartFailure(
          startFailureOf({ failure: asked.failure, retry: input }),
        );
        reload();
        return false;
      }
      setEntries((current) =>
        withEntry({ entries: current, entry: asked.value }),
      );
      return true;
    },
    [requests, reload],
  );

  const undo = useCallback(
    async (changeId: string): Promise<string | undefined> => {
      const undone = await requests.undo(changeId);
      if (!undone.ok) return failureTextOf(undone.failure);
      setEntries((current) =>
        withEntry({ entries: current, entry: undone.value }),
      );
      return undefined;
    },
    [requests],
  );

  return {
    client,
    entries,
    agent,
    pendingAgent,
    modelAgentId: pendingAgent ?? agent?.id,
    textOf: (answer: AnswerEntry) => {
      const streamed = texts[answer.id];
      return answer.state === "running" && streamed?.startsWith(answer.text)
        ? streamed
        : answer.text;
    },
    isRunning: isWaiting || hasRunningAnswer(entries),
    startFailure,
    announcement,
    reload,
    send,
    undo,
    stop: () => requests.stop().then(() => undefined),
    chooseMoney: async (options: {
      entryId: string;
      choice: MoneyChoice;
    }): Promise<string | undefined> => {
      const chosen = await requests.chooseMoney(options);
      if (!chosen.ok) return failureTextOf(chosen.failure);
      setEntries((current) =>
        withEntry({ entries: current, entry: chosen.value }),
      );
      return undefined;
    },
    answerPermission: async (options: {
      entryId: string;
      answer: PermissionAnswer;
    }): Promise<string | undefined> => {
      const answered = await requests.answerPermission(options);
      if (!answered.ok) return failureTextOf(answered.failure);
      setEntries((current) =>
        withEntry({ entries: current, entry: answered.value }),
      );
      return undefined;
    },
    chooseAgent: async (next: {
      id: string;
      name: string;
    }): Promise<string | undefined> => {
      agentRevision.current++;
      setPendingAgent(next.id);
      try {
        const saved = await requests.saveAgent(next.id);
        if (!saved.ok) return failureTextOf(saved.failure);
        setAgent({ id: next.id, name: next.name, signIn: "unknown" });
        return undefined;
      } finally {
        agentRevision.current++;
        setPendingAgent(undefined);
        reload();
      }
    },
  };
}
