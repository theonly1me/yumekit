import type { MediaAccess } from "@yumekit/media-access";
import {
  geminiApiUrl,
  geminiRequest,
  requestBytes,
  requestJson,
  type SendRequest,
} from "../geminiApi.ts";
import type { Outcome } from "../toolResults.ts";
import {
  errorTextOf,
  interactionSchema,
  outputPartOf,
  type Interaction,
  type OutputPart,
  type OutputPartType,
} from "./interaction.ts";

export const pollIntervalSeconds = 10;

export const maximumPolls = 55;

export type Wait = (seconds: number) => Promise<void>;

export interface InteractionConnection {
  sendRequest: SendRequest;
  access: MediaAccess;
  wait: Wait;
  reportProgress: (poll: number) => Promise<void>;
}

export interface FinishedOutput {
  bytes: Buffer;
  mimeType: string;
  interaction: Interaction;
}

async function readInteraction(options: {
  connection: InteractionConnection;
  request: Request;
}): Promise<Outcome<Interaction, string>> {
  const sent = await requestJson({
    sendRequest: options.connection.sendRequest,
    request: options.request,
  });
  if (!sent.ok) return sent;
  const interaction = interactionSchema.safeParse(sent.value);
  if (!interaction.success) {
    return {
      ok: false,
      failure: `The Gemini API sent an interaction that yumekit cannot read: ${interaction.error.message}`,
    };
  }
  return { ok: true, value: interaction.data };
}

async function waitUntilDone(options: {
  connection: InteractionConnection;
  created: Interaction;
}): Promise<Outcome<Interaction, string>> {
  const { connection } = options;
  let interaction = options.created;
  for (let poll = 1; interaction.status === "in_progress"; poll += 1) {
    if (poll > maximumPolls) {
      return {
        ok: false,
        failure: `The Gemini API did not finish the interaction ${interaction.id} in ${String(maximumPolls * pollIntervalSeconds)} seconds.`,
      };
    }
    await connection.wait(pollIntervalSeconds);
    await connection.reportProgress(poll);
    const read = await readInteraction({
      connection,
      request: geminiRequest({
        url: `${geminiApiUrl}/interactions/${encodeURIComponent(interaction.id)}`,
        access: connection.access,
      }),
    });
    if (!read.ok) return read;
    interaction = read.value;
  }
  if (interaction.status !== "completed") {
    const errors = errorTextOf(interaction);
    return {
      ok: false,
      failure: `The Gemini API ended the interaction ${interaction.id} with the status ${interaction.status}${errors === "" ? "." : `: ${errors}`}`,
    };
  }
  return { ok: true, value: interaction };
}

function isGeminiUrl(uri: string): boolean {
  return (
    URL.canParse(uri) && new URL(uri).origin === new URL(geminiApiUrl).origin
  );
}

async function outputBytes(options: {
  connection: InteractionConnection;
  output: OutputPart;
}): Promise<Outcome<Buffer, string>> {
  const { output, connection } = options;
  if (output.kind === "data") return { ok: true, value: output.bytes };
  const request = isGeminiUrl(output.uri)
    ? geminiRequest({ url: output.uri, access: connection.access })
    : new Request(output.uri);
  return requestBytes({ sendRequest: connection.sendRequest, request });
}

export async function requestOutput(options: {
  connection: InteractionConnection;
  body: Record<string, unknown>;
  output: { type: OutputPartType; defaultMimeType: string };
}): Promise<Outcome<FinishedOutput, string>> {
  const { connection } = options;
  const created = await readInteraction({
    connection,
    request: geminiRequest({
      url: `${geminiApiUrl}/interactions`,
      access: connection.access,
      body: options.body,
    }),
  });
  if (!created.ok) return created;
  const done = await waitUntilDone({ connection, created: created.value });
  if (!done.ok) return done;
  const output = outputPartOf({ interaction: done.value, ...options.output });
  if (!output) {
    return {
      ok: false,
      failure: `The Gemini API finished the interaction ${done.value.id} with no ${options.output.type}.`,
    };
  }
  const bytes = await outputBytes({ connection, output });
  if (!bytes.ok) return bytes;
  return {
    ok: true,
    value: {
      bytes: bytes.value,
      mimeType: output.mimeType,
      interaction: done.value,
    },
  };
}
