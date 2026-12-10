import { useState } from "react";
import { z } from "zod";
import type { EngineClient } from "../engine/engineClient.js";
import { AiModels } from "../settings/aiModels/AiModels.js";
import { LeadAccessGroup } from "../settings/leadAccess/LeadAccessGroup.js";
import { LimitsGroup } from "../settings/limits/LimitsGroup.js";
import { ServicesGroup } from "../settings/services/index.js";
import { ThemeRow } from "../settings/ThemeRow.js";
import { Sheet } from "../sheets/Sheet.js";
import { ToolsPane } from "../tools/ToolsPane.js";
import type { HomeAgent } from "./homeApi.js";
import "../settings/settings.css";

const savedAgentSchema = z.object({ agent: z.string() });

function HomeAgentGroup(props: {
  client: EngineClient;
  agents: HomeAgent[];
  onChanged: () => void;
}) {
  const [savingId, setSavingId] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const current = props.agents.find((agent) => agent.in_use);

  const choose = async (agentId: string) => {
    setSavingId(agentId);
    setFailure(undefined);
    const reply = await props.client.readJson({
      path: "/api/settings/agent",
      method: "PUT",
      body: { agent: agentId },
      schema: savedAgentSchema,
    });
    setSavingId(undefined);
    if (!reply.ok) {
      setFailure(
        reply.failure.kind === "request-failed"
          ? reply.failure.message
          : "yumekit could not save the choice.",
      );
      return;
    }
    props.onChanged();
  };

  return (
    <section className="setting-group" aria-labelledby="home-ai-title">
      <h3 id="home-ai-title">Who makes the film</h3>
      <p className="fact">
        The AI app on this computer writes the story and makes the film with
        you.
      </p>
      <ul className="setting-rows" aria-label="AI apps">
        {props.agents.map((agent) => (
          <li key={agent.id} className="setting-row">
            <span>
              {agent.name}
              <em>
                {agent.sign_in === "signed-in"
                  ? "Signed in."
                  : agent.sign_in === "signed-out"
                    ? "Not signed in."
                    : "Installed."}
              </em>
            </span>
            {savingId === agent.id ? (
              <span role="status">Saving</span>
            ) : agent.in_use ? (
              <span className="in-use">In use</span>
            ) : (
              <button
                type="button"
                aria-label={`Use ${agent.name}`}
                disabled={savingId !== undefined}
                onClick={() => {
                  choose(agent.id).catch(() => undefined);
                }}
              >
                Use this
              </button>
            )}
          </li>
        ))}
      </ul>
      {failure === undefined ? undefined : (
        <p className="failure" role="alert">
          {failure}
        </p>
      )}
      <AiModels
        client={props.client}
        agentId={current?.id}
        roles={["lead", "critic"]}
      />
    </section>
  );
}

export function HomeSettingsSheet(props: {
  client: EngineClient;
  agents: HomeAgent[];
  onAgentsChanged: () => void;
  onClose: () => void;
}) {
  const [openServerId, setOpenServerId] = useState<string>();
  const active = props.agents.find((agent) => agent.in_use);
  const activeChatAgent =
    active === undefined
      ? undefined
      : {
          id: active.id,
          name: active.name,
          signIn: active.sign_in ?? "unknown",
        };

  return (
    <Sheet titleId="home-settings-title" onClose={props.onClose}>
      <div className="sheet-body">
        <h2 id="home-settings-title">Settings</h2>
        <HomeAgentGroup
          client={props.client}
          agents={props.agents}
          onChanged={props.onAgentsChanged}
        />
        <LeadAccessGroup client={props.client} agent={activeChatAgent} />
        <LimitsGroup client={props.client} hideProjectLimits />
        <ThemeRow />
        <ServicesGroup client={props.client} />
        <section className="setting-group" aria-labelledby="home-tools-title">
          <h3 id="home-tools-title">Media tools and keys</h3>
          <ToolsPane
            client={props.client}
            openServerId={openServerId}
            onOpenServer={setOpenServerId}
          />
        </section>
      </div>
    </Sheet>
  );
}
