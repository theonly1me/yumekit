import {
  noCriticFailure,
  noPersonFailure,
  type AskCritic,
  type AskHelper,
  type AskPerson,
  type TellPerson,
} from "@yumekit/harness-mcp";
import type { Chat } from "../chat/chat.js";
import { noChatHelper } from "../chat/helpers/helperDesk.js";

export interface ChatHooks {
  askHelper: AskHelper;
  askCritic: AskCritic;
  askPerson: AskPerson;
  tellPerson: TellPerson;
  confirmGatewayRequest: Chat["confirmGatewayRequest"];
}

export function chatHooksOf(chat: { current: Chat | undefined }): ChatHooks {
  return {
    confirmGatewayRequest: (detail) =>
      chat.current?.confirmGatewayRequest(detail) ?? Promise.resolve(false),
    askHelper: (request) => chat.current?.askHelper(request) ?? noChatHelper,
    askCritic: (request) =>
      chat.current?.askCritic(request) ??
      Promise.resolve({ ok: false, failure: noCriticFailure }),
    tellPerson: (text) =>
      Promise.resolve(chat.current?.outside.tell(text) ?? false),
    askPerson: (questions) =>
      chat.current?.askPerson(questions) ??
      Promise.resolve({ ok: false, failure: noPersonFailure }),
  };
}
