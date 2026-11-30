import { useRef, useState } from "react";
import type { AgentModels, AiRole, ModelChoice } from "./aiModelRequests.js";
import { effortLabelOf, roleTexts } from "./aiModelTexts.js";
import type { SaveChoice } from "./useAiModels.js";

const customOption = "custom-model-id";

export function RoleChoiceRow(props: {
  agent: AgentModels;
  role: AiRole;
  onSave: SaveChoice;
}) {
  const { agent, role } = props;
  const texts = roleTexts[role];
  const saved = agent[role];
  const [draft, setDraft] = useState<ModelChoice>();
  const [customText, setCustomText] = useState<string>();
  const [note, setNote] = useState<{ text: string; isFailure: boolean }>();
  const lastSave = useRef(Promise.resolve<string | undefined>(undefined));
  const choice = draft ?? saved;
  const model = choice.model ?? "";
  const isCustom =
    customText !== undefined || (model !== "" && !agent.models.includes(model));
  const efforts = agent.modelEfforts?.[model] ?? agent.efforts;
  const save = (change: { choice: ModelChoice; message?: string }) => {
    const next = change.choice;
    setDraft(next);
    setNote(undefined);
    const write = () => props.onSave({ agent: agent.id, role, choice: next });
    const saving = lastSave.current.then(write, write);
    lastSave.current = saving;
    const finish = (failure: string | undefined) => {
      if (lastSave.current !== saving) return;
      setDraft(undefined);
      setNote(
        failure === undefined
          ? { text: change.message ?? "Saved.", isFailure: false }
          : { text: `Not saved. ${failure}`, isFailure: true },
      );
    };
    saving.then(finish, () => {
      finish("Try again.");
    });
  };
  const chooseModel = (value: string) => {
    const supported = agent.modelEfforts?.[value];
    const effort = choice.effort;
    const resetsEffort =
      effort !== undefined &&
      supported !== undefined &&
      !supported.includes(effort);
    save({
      choice: {
        ...(value === "" ? {} : { model: value }),
        ...(effort !== undefined && !resetsEffort ? { effort } : {}),
      },
      ...(resetsEffort
        ? { message: "Saved. This model uses its default effort." }
        : {}),
    });
  };
  const saveCustom = () => {
    const value = customText?.trim();
    if (value && value !== model) chooseModel(value);
  };
  return (
    <li className="setting-row role-choice">
      <span className="setting-name">
        {texts.name}
        <em>{texts.about}</em>
      </span>
      <div className="role-fields">
        <label className="role-field">
          <span>Model</span>
          <select
            aria-label={`${texts.name}: model`}
            value={isCustom ? customOption : model}
            onChange={(event) => {
              const next = event.target.value;
              setCustomText(next === customOption ? "" : undefined);
              if (next === customOption) {
                setNote(undefined);
              } else chooseModel(next);
            }}
          >
            <option value="">{agent.name} default</option>
            {agent.models.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
            <option value={customOption}>Enter a model ID</option>
          </select>
        </label>
        {isCustom ? (
          <label className="role-field">
            <span>Model ID</span>
            <input
              aria-label={`${texts.name}: model ID`}
              value={customText ?? model}
              spellCheck={false}
              autoComplete="off"
              onChange={(event) => {
                setCustomText(event.target.value);
                setNote(undefined);
              }}
              onBlur={saveCustom}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
            />
          </label>
        ) : undefined}
        {agent.efforts.length === 0 ? undefined : (
          <label className="role-field">
            <span>Reasoning effort</span>
            <select
              aria-label={`${texts.name}: effort`}
              value={choice.effort ?? ""}
              onChange={(event) => {
                const effort = event.target.value;
                save({
                  choice: {
                    ...(model.trim() ? { model: model.trim() } : {}),
                    ...(effort ? { effort } : {}),
                  },
                });
              }}
            >
              <option value="">{agent.name} decides</option>
              {[
                ...new Set([
                  ...efforts,
                  ...(choice.effort ? [choice.effort] : []),
                ]),
              ].map((effort) => (
                <option key={effort} value={effort}>
                  {effortLabelOf(effort)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {note === undefined ? undefined : (
        <p
          className={note.isFailure ? "change-failure" : "limit-value"}
          role={note.isFailure ? "alert" : "status"}
        >
          {note.text}
        </p>
      )}
    </li>
  );
}
