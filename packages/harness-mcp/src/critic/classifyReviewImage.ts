import { type Asset, type CastMember } from "@yumekit/project";
import type { HarnessContext } from "../context.js";
import { idInput } from "../inputs.js";
import { mediaFailureOf } from "../media/mediaFailures.js";
import { failureResult, successResult } from "../results.js";
import type { CriticDesk } from "./criticDesk.js";
import { joinedContent, pictureOf } from "./criticPictures.js";
import type { SheetJob } from "./sheet/sheetJob.js";
import type { StartJob } from "./start/startJob.js";

const inspectHint =
  "Continue with view_for_review and check the picture yourself.";
function memberFacts(member: CastMember) {
  return [
    member.name,
    member.description,
    ...(member.facts ?? []),
    ...(member.briefFacts ?? []),
  ].join("\n");
}

function contextOf(job: StartJob | SheetJob) {
  const facts =
    job.kind === "sheet"
      ? [memberFacts(job.member), ...job.lookLines]
      : [
          job.shot.action,
          ...job.members.map(memberFacts),
          ...(job.design?.members.flatMap((entry) =>
            entry.questions.map((question) => question.text),
          ) ?? []),
        ];
  return facts.join("\n").slice(0, 16000);
}

function referenceOf(options: {
  job: StartJob | SheetJob;
  target: Asset;
  referenceId: string | undefined;
}) {
  const { job, target, referenceId } = options;
  const references = job.pictures.filter(
    (picture) =>
      picture.kind === "image" &&
      picture.id !== target.id &&
      (job.kind === "sheet" ||
        (picture.id !== job.picture.id &&
          picture.id !== job.endPicture?.id &&
          picture.id !== job.previousEnd?.id)),
  );
  if (referenceId !== undefined)
    return references.find((asset) => asset.id === referenceId);
  const turnaround = job.design?.members.find((entry) =>
    references.some((asset) => asset.id === entry.turnaround?.id),
  )?.turnaround;
  return turnaround ?? references[0];
}

function targetsOf(job: StartJob | SheetJob): Asset[] {
  const pictures =
    job.kind === "sheet" ? job.pictures : [job.picture, job.endPicture];
  return pictures.filter((asset): asset is Asset => asset?.kind === "image");
}

export function pictureReviewBrief(options: {
  context: HarnessContext;
  job: StartJob | SheetJob;
  brief: string;
}) {
  if (!options.context.mediaTools.reviewImagesEnabled()) return options.brief;
  const targets = targetsOf(options.job);
  if (!targets.length) return options.brief;
  return [
    options.brief,
    `Picture classification targets: ${targets.map((asset) => asset.id).join(", ")}.`,
  ].join("\n");
}

export function registerClassifyReviewImage(
  context: HarnessContext & { critics: CriticDesk },
) {
  context.tools.add({
    name: "classify_review_image",
    description:
      "Ask the selected decision model about a start, end or sheet picture in this review. Returns the likely fault, its probability and confidence in the category. A finding guides inspection.",
    inputSchema: {
      asset_id: idInput("The target picture in this review."),
      reference_asset_id: idInput(
        "An optional cast reference picture in this review.",
      ).optional(),
    },
    run: async ({ input, reviewJobId }) => {
      const job =
        reviewJobId === undefined
          ? undefined
          : context.critics.jobOf(reviewJobId);
      if (job?.kind !== "sheet" && job?.kind !== "start")
        return failureResult({
          kind: "no-picture-review",
          message: "This tool needs an active sheet or start picture review.",
          hint: inspectHint,
        });
      const target = targetsOf(job).find(
        (asset) => asset.id === input.asset_id,
      );
      const reference =
        target &&
        referenceOf({ job, target, referenceId: input.reference_asset_id });
      if (
        !target ||
        (input.reference_asset_id !== undefined && reference === undefined)
      )
        return failureResult({
          kind: "not-in-review",
          message:
            "The target or reference is not an eligible picture in this review.",
          hint: inspectHint,
        });
      if (!context.mediaTools.reviewImagesEnabled())
        return failureResult({
          kind: "classification-off",
          message: "No decision provider is selected for picture reviews.",
          hint: inspectHint,
        });
      const pictures = [target, ...(reference ? [reference] : [])];
      const rendered = await joinedContent(
        pictures.map((asset) => pictureOf({ context, asset, label: asset.id })),
      );
      if (!rendered.ok) return failureResult(rendered.failure);
      const images = rendered.value.flatMap((part) =>
        part.type === "image" ? [part.data] : [],
      );
      const run = await context.mediaTools.run({
        capability: "review-image",
        input: { images, facts: contextOf(job) },
        fileStem: target.id,
        outputDirectory: context.store.folder,
      });
      if (!run.ok)
        return failureResult({
          ...mediaFailureOf(run.failure),
          hint: inspectHint,
        });
      const finding = run.value.result.finding;
      if (!finding)
        return failureResult({
          kind: "no-image-finding",
          message: "The service returned no image finding.",
          hint: inspectHint,
        });
      return successResult({
        line: `The decision model selected "${finding.category}". Complete the visual review.`,
        data: {
          asset_id: target.id,
          ...(reference ? { reference_asset_id: reference.id } : {}),
          server: run.value.server,
          model: run.value.model,
          ...finding,
        },
      });
    },
  });
}
