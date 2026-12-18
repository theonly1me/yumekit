import { randomBytes } from "node:crypto";

export type FileLinkFolder = "exports" | "renders";

export interface IssuedFileLink {
  folder: FileLinkFolder;
  fileName: string;
  ticket: string;
  streamUrl: string;
  downloadUrl: string;
  expiresAt: string;
}

export interface FileLinkStore {
  issue: (options: {
    folder: FileLinkFolder;
    fileName: string;
  }) => IssuedFileLink;
  isValid: (options: {
    ticket: string;
    folder: FileLinkFolder;
    fileName: string;
  }) => boolean;
}

interface TicketRecord {
  folder: FileLinkFolder;
  fileName: string;
  expiresAtMilliseconds: number;
}

const ticketLifetimeMilliseconds = 10 * 60 * 1000;

function encodedPathOf(fileName: string): string {
  return fileName.split("/").map(encodeURIComponent).join("/");
}

export function createFileLinkStore(options?: {
  now?: () => number;
  lifetimeMilliseconds?: number;
}): FileLinkStore {
  const now = options?.now ?? (() => Date.now());
  const lifetime = options?.lifetimeMilliseconds ?? ticketLifetimeMilliseconds;
  const tickets = new Map<string, TicketRecord>();

  const prune = (): void => {
    const current = now();
    for (const [key, entry] of tickets.entries()) {
      if (entry.expiresAtMilliseconds <= current) tickets.delete(key);
    }
  };

  return {
    issue: ({ folder, fileName }) => {
      prune();
      const ticket = randomBytes(24).toString("base64url");
      const expiresAtMilliseconds = now() + lifetime;
      tickets.set(ticket, { folder, fileName, expiresAtMilliseconds });
      const basePath = `/api/${folder}/${encodedPathOf(fileName)}`;
      const encodedTicket = encodeURIComponent(ticket);
      return {
        folder,
        fileName,
        ticket,
        streamUrl: `${basePath}?ticket=${encodedTicket}`,
        downloadUrl: `${basePath}?ticket=${encodedTicket}&download=1`,
        expiresAt: new Date(expiresAtMilliseconds).toISOString(),
      };
    },
    isValid: ({ ticket, folder, fileName }) => {
      prune();
      const entry = tickets.get(ticket);
      if (entry === undefined) return false;
      return entry.folder === folder && entry.fileName === fileName;
    },
  };
}

export function isAllowedFileTicket(options: {
  fileLinks: FileLinkStore;
  method: string | undefined;
  segments: string[];
  query: URLSearchParams;
}): boolean {
  if (options.method !== "GET" && options.method !== "HEAD") return false;
  const ticket = options.query.get("ticket");
  if (ticket === null || ticket === "") return false;
  const [prefix, folder, ...rest] = options.segments;
  if (prefix !== "api" || rest.length === 0) return false;
  if (folder !== "exports" && folder !== "renders") return false;
  if (folder === "exports" && rest.length !== 1) return false;
  if (folder === "renders" && rest.length > 2) return false;
  return options.fileLinks.isValid({
    ticket,
    folder,
    fileName: rest.join("/"),
  });
}
