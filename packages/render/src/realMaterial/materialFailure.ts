export type MaterialFailure = { message: string; hint?: string } & (
  | { kind: "browser-not-installed" }
  | { kind: "page-not-loaded"; url: string }
  | { kind: "cutout-needs-macos"; operatingSystem: string }
  | { kind: "cutout-tool-missing" }
  | { kind: "no-subject-found" }
  | { kind: "cutout-failed"; stderrTail: string }
);
