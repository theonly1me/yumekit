import { useEffect, useState, type SubmitEvent } from "react";
import { z } from "zod";
import type { EngineClient } from "../../engine/engineClient.js";
import { mediaServerRequests } from "../../tools/mediaServers.js";
import { failureTextOf } from "../../tools/requestText.js";

const statusSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("direct") }),
  z.object({ kind: z.literal("invalid") }),
  z.object({ kind: z.literal("gateway"), endpoint: z.string() }),
]);
const setting = "YUMEKIT_MEDIA_GATEWAY";

export function MediaGateway({ client }: { client: EngineClient }) {
  const [status, setStatus] = useState<z.infer<typeof statusSchema>>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    client
      .readJson({ path: "/api/media-gateway", schema: statusSchema })
      .then((reply) => {
        if (!active) return;
        if (reply.ok) setStatus(reply.value);
        else setMessage(failureTextOf(reply.failure));
      })
      .catch(() => {
        if (active) setMessage("Cannot read the gateway settings.");
      });
    return () => {
      active = false;
    };
  }, [client]);

  async function change(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const address = data.get("endpoint");
    const token = data.get("token");
    if (typeof address !== "string" || typeof token !== "string") return;
    const endpoint = address.trim();
    const requests = mediaServerRequests(client);
    const remove =
      event.nativeEvent.submitter?.getAttribute("value") === "remove";
    setBusy(true);
    try {
      const reply = remove
        ? await requests.removeKey(setting)
        : await requests.saveKey({
            variable: setting,
            value: JSON.stringify({ endpoint, token }),
          });
      if (!reply.ok) {
        setMessage(failureTextOf(reply.failure));
        return;
      }
      setStatus(remove ? { kind: "direct" } : { kind: "gateway", endpoint });
      form.reset();
      setMessage(remove ? "Gateway disconnected." : "Gateway saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="key-guide">
      <summary>
        Media gateway{status?.kind === "gateway" ? " (configured)" : ""}
      </summary>
      <p>
        Cloudflare uses the provider keys saved on your gateway. Other
        OpenAI-compatible gateways support OpenAI media requests.
      </p>
      {status?.kind === "gateway" && <p>Requests go to {status.endpoint}</p>}
      {status?.kind === "invalid" && (
        <p>The saved gateway settings need repair.</p>
      )}
      <form
        className="key-form"
        onSubmit={(event) => {
          change(event).catch(() => {
            setMessage("Cannot update the media gateway.");
          });
        }}
      >
        <label>
          Gateway URL
          <input
            name="endpoint"
            type="url"
            required
            defaultValue={status?.kind === "gateway" ? status.endpoint : ""}
          />
        </label>
        <label>
          Gateway token or 1Password reference
          <input name="token" type="password" required autoComplete="off" />
        </label>
        <button type="submit" disabled={busy}>
          Save gateway
        </button>
        {status && status.kind !== "direct" && (
          <button type="submit" value="remove" formNoValidate disabled={busy}>
            Disconnect gateway
          </button>
        )}
      </form>
      {message && <p role="status">{message}</p>}
    </details>
  );
}
