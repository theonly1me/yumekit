import { basename, join } from "node:path";
import { platformIds } from "@yumekit/project";
import { z } from "zod";
import { exportsFolderOf } from "../exports/exportFiles.js";
import { revealCommandOf, revealFile } from "../exports/revealFile.js";
import { revealTargetOf } from "../exports/revealTarget.js";
import { fileInside } from "../files/fileInside.js";
import { listVideoFiles } from "../files/listVideoFiles.js";
import { sendFile } from "../files/sendFile.js";
import { dispositionForFileName } from "../uploads/downloadName.js";
import { isAgentCall } from "./chatRoutes.js";
import { anySegment, type Exchange, type Route } from "./exchange.js";
import { readJsonBody } from "./readJsonBody.js";
import { notFound, sendJson, type Failure } from "./responses.js";

const startBodySchema = z.strictObject({
  platform_ids: z.array(z.enum(platformIds)).max(platformIds.length).optional(),
  output_ids: z.array(z.string().min(1).max(64)).min(1).max(20),
  scale: z.union([z.literal(1), z.literal(0.5), z.literal(0.25)]).default(1),
  largest_megabytes: z.number().positive().max(10_000).optional(),
  short_side_pixels: z.number().int().min(144).optional(),
});

const revealBodySchema = z.strictObject({ path: z.string().min(1).max(4096) });

const fileLinkBodySchema = z.strictObject({
  folder: z.enum(["exports", "renders"]),
  file_name: z.string().min(1).max(512),
});

const notForTheAi: Failure = {
  status: 403,
  kind: "export-not-for-the-ai",
  message: "Only the person exports the film and opens its folder.",
};

async function startExport(exchange: Exchange): Promise<Failure | undefined> {
  if (isAgentCall(exchange)) return notForTheAi;
  const body = await readJsonBody({
    request: exchange.request,
    schema: startBodySchema,
  });
  if (!body.ok) return body.failure;
  const started = exchange.context.chat.exports.start({
    by: "person",
    outputIds: body.value.output_ids,
    platformIds: body.value.platform_ids,
    scale: body.value.scale,
    largestMegabytes: body.value.largest_megabytes,
    shortSidePixels: body.value.short_side_pixels,
  });
  if (!started.ok) return { status: 409, ...started.failure };
  sendJson({
    response: exchange.response,
    status: 202,
    body: started.value,
  });
  return undefined;
}

async function revealExport(exchange: Exchange): Promise<Failure | undefined> {
  if (isAgentCall(exchange)) return notForTheAi;
  const body = await readJsonBody({
    request: exchange.request,
    schema: revealBodySchema,
  });
  if (!body.ok) return body.failure;
  const target = await revealTargetOf({
    projectFolder: exchange.context.projectFolder,
    path: body.value.path,
  });
  if (target.kind === "missing") {
    return notFound("The file is not there any more.");
  }
  if (target.kind === "outside") {
    return {
      status: 403,
      kind: "file-outside-project",
      message: "yumekit shows only files inside the project folder.",
    };
  }
  const { file } = target;
  const revealed = await revealFile(
    revealCommandOf({ platform: process.platform, file }),
  );
  if (!revealed.ok) return { status: 502, ...revealed.failure };
  sendJson({ response: exchange.response, status: 200, body: { file } });
  return undefined;
}

async function listExports(exchange: Exchange): Promise<Failure | undefined> {
  const files = await listVideoFiles(exchange.context.projectFolder);
  sendJson({ response: exchange.response, status: 200, body: { files } });
  return undefined;
}

async function createFileLink(
  exchange: Exchange,
): Promise<Failure | undefined> {
  const body = await readJsonBody({
    request: exchange.request,
    schema: fileLinkBodySchema,
  });
  if (!body.ok) return body.failure;
  const { folder, file_name: fileName } = body.value;
  const segments = fileName.split("/");
  const maxSegments = folder === "exports" ? 1 : 2;
  if (segments.length > maxSegments || segments.some((part) => part === "")) {
    return notFound("The project has no such video file.");
  }
  const baseFolder =
    folder === "exports"
      ? exportsFolderOf(exchange.context.projectFolder)
      : join(exchange.context.projectFolder, "renders");
  const file = await fileInside({ folder: baseFolder, segments });
  if (file === undefined) {
    return notFound("The project has no such video file.");
  }
  const issued = exchange.context.fileLinks.issue({ folder, fileName });
  sendJson({
    response: exchange.response,
    status: 200,
    body: {
      folder: issued.folder,
      file_name: issued.fileName,
      stream_url: issued.streamUrl,
      download_url: issued.downloadUrl,
      expires_at: issued.expiresAt,
    },
  });
  return undefined;
}

async function sendExportFile(
  exchange: Exchange,
): Promise<Failure | undefined> {
  const file = await fileInside({
    folder: exportsFolderOf(exchange.context.projectFolder),
    segments: exchange.parameters,
  });
  if (file === undefined) return notFound("The project has no such export.");
  if (exchange.query.get("download") === "1") {
    exchange.response.setHeader(
      "Content-Disposition",
      dispositionForFileName(basename(file)),
    );
  }
  await sendFile({
    request: exchange.request,
    response: exchange.response,
    file,
    contentSecurityPolicy: "default-src 'none'; sandbox",
  });
  return undefined;
}

export const exportRoutes: Route[] = [
  { method: "GET", pattern: ["api", "exports"], handle: listExports },
  { method: "POST", pattern: ["api", "exports"], handle: startExport },
  { method: "POST", pattern: ["api", "file-links"], handle: createFileLink },
  {
    method: "POST",
    pattern: ["api", "exports", "reveal"],
    handle: revealExport,
  },
  {
    method: "GET",
    pattern: ["api", "exports", anySegment],
    handle: sendExportFile,
  },
];
