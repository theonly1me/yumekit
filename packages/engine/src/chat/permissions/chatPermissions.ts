import type { ChatPermissions } from "../chatInterface.js";
import type { RunState } from "../requestStart.js";
import type { PermissionDesk } from "./permissionDesk.js";

export function chatPermissionsOf(options: {
  desk: PermissionDesk;
  state: RunState;
}): ChatPermissions {
  const { desk, state } = options;
  return {
    ask: ({ call, isLead }) =>
      desk.ask({ call, isLeadAtWork: isLead && state.phase === "running" }),
    isRequestOn: () => state.phase !== "idle",
    checkFile: desk.checkFile,
    answer: desk.answer,
  };
}
