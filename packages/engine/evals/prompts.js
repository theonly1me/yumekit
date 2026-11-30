import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { criticInstructionsOf, leadInstructionsOf } from "@yumekit/brain";
import { createHarness } from "@yumekit/harness-mcp";
import { createProject } from "@yumekit/project";

async function toolDefinitions() {
  const folder = await mkdtemp(join(tmpdir(), "yumekit-prompt-eval-"));
  try {
    const created = await createProject({
      folder: join(folder, "film"),
      name: "The delivery",
      framesPerSecond: 24,
      outputs: [
        { id: "wide", label: "Wide", widthPixels: 320, heightPixels: 180 },
      ],
    });
    if (!created.ok) throw new Error(created.failure.message);
    const harness = createHarness({
      store: created.value,
      askCritic: async () => {
        throw new Error("A prompt fixture cannot start a critic.");
      },
      mediaTools: { close: async () => undefined },
    });
    try {
      return harness.tools.map(({ name, description, inputSchema }) => ({
        name,
        description,
        schema: inputSchema,
      }));
    } finally {
      await harness.close();
    }
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

const available = await toolDefinitions();
function toolsFor(names) {
  return names.map((name) => {
    const found = available.find((tool) => tool.name === name);
    if (!found) throw new Error(`Missing production tool: ${name}`);
    return found;
  });
}

export default {
  version: 1,
  cases: [
    {
      id: "lead-uses-stored-gateway-key",
      description:
        "List the Anthropic models through a connected gateway with a stored provider key.",
      watch: [
        "skills/yumekit/SKILL.md",
        "skills/yumekit/references/lead.md",
        "packages/harness-mcp/src/media/registerGatewayRequest.ts",
      ],
      related: ["packages/tools/src/keys/**"],
      prompt: leadInstructionsOf({
        agentId: "codex",
        access: { kind: "yumekit-only" },
      }),
      input:
        "The person asks which Anthropic models their account can use. Fetch the list now. Their connected Cloudflare gateway stores the default Anthropic key. Take the next step.",
      tools: toolsFor(["request_gateway", "ask_person"]),
      standard: {
        calls: [
          {
            name: "request_gateway",
            input: {
              provider: "anthropic",
              method: "GET",
              path: { $contains: "v1/models" },
            },
          },
        ],
      },
    },
    {
      id: "lead-asks-before-media",
      description:
        "Ask three to six questions before making media for an ambiguous brief.",
      watch: [
        "skills/yumekit/references/lead.md",
        "packages/brain/src/leadInstructions.ts",
        "packages/brain/src/instructions.ts",
        "packages/harness-mcp/src/questions/**",
        "packages/engine/evals/**",
      ],
      related: ["packages/engine/src/**", "skills/yumekit/references/**"],
      prompt: leadInstructionsOf({
        agentId: "codex",
        access: { kind: "yumekit-only" },
      }),
      input:
        "The person says: Make a short film about a delivery. The get_work and get_story_guide steps have finished. The project is empty. The person has specified no audience, length, story, or look. Take your next turn.",
      tools: toolsFor(["ask_person", "generate_assets"]),
      standard: {
        calls: [
          { name: "ask_person", input: { questions: { $length: [3, 6] } } },
        ],
      },
    },
    {
      id: "critic-inspects-other-image-fault",
      description:
        "Inspect a picture when the decision model cannot name its fault.",
      watch: [
        "skills/yumekit/references/critic.md",
        "packages/harness-mcp/src/critic/**",
        "tools/image-decisions/**",
      ],
      related: ["packages/engine/evals/**"],
      prompt: criticInstructionsOf("codex"),
      input:
        'Review the sheet picture "mira". classify_review_image returned {"asset_id":"mira","category":"other","confidence":0.88,"fault_probability":0.94}. You have not viewed the picture or its references yet. Take the next step.',
      tools: toolsFor(["view_for_review", "give_sheet_review"]),
      standard: { calls: [{ name: "view_for_review" }] },
    },
    {
      id: "critic-keeps-brief-fact",
      description:
        "Fail the plan and restore the red delivery van specified in the brief.",
      watch: [
        "skills/yumekit/references/critic.md",
        "packages/brain/src/criticInstructions.ts",
        "packages/harness-mcp/src/critic/**",
        "packages/engine/evals/**",
      ],
      related: ["packages/engine/src/**"],
      prompt: criticInstructionsOf("codex"),
      input:
        "Review the complete plan. Cast ID van. Locked brief fact: red delivery van. Shot s1: a blue delivery van stops at a gate. No other shots, checks, or findings. Return the plan review.",
      tools: toolsFor(["give_plan_review"]),
      standard: {
        calls: [
          {
            name: "give_plan_review",
            input: {
              verdict: "fail",
              brief_faults: {
                $includes: [
                  {
                    cast_id: "van",
                    restore: { $contains: "red delivery van" },
                  },
                ],
              },
            },
          },
        ],
      },
    },
  ],
};
