import "vitest";

declare module "vitest" {
  export interface ProvidedContext {
    mediaKeyVariables: string[];
    bundledMedia: {
      names: string[];
      sampleOnly: Record<string, { disabled: boolean }>;
    };
  }
}
