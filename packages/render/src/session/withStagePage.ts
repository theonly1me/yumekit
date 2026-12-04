import type { StagePage } from "../browser/openStagePage.js";
import { fail, type Outcome } from "../outcome.js";
import { checkModuleScenes } from "../project/checkModuleScenes.js";
import type { LoadedOutput } from "../project/loadOutput.js";
import type { RenderFailure, RenderScale } from "../renderFailure.js";
import { loadStagePage } from "./loadStagePage.js";
import { startStageHost } from "./stageHost.js";

export interface StagePages {
  first: StagePage;
  all: StagePage[];
}

export async function withStagePages<Value>(options: {
  loaded: LoadedOutput;
  scale: RenderScale;
  pageCount: number;
  use: (stagePages: StagePages) => Promise<Outcome<Value, RenderFailure>>;
}): Promise<Outcome<Value, RenderFailure>> {
  const { loaded, scale } = options;
  const sceneFailure = checkModuleScenes(loaded);
  if (sceneFailure !== undefined) {
    return fail(sceneFailure);
  }
  const started = await startStageHost({ projectFolder: loaded.folder });
  if (!started.ok) {
    return started;
  }
  const host = started.value;
  try {
    const openOne = async () =>
      loadStagePage({
        host,
        page: await host.openPage({ output: loaded.output, scale }),
        loaded,
      });
    const first = await openOne();
    const others = await Promise.all(
      Array.from({ length: Math.max(0, options.pageCount - 1) }, openOne),
    );
    return await options.use({ first, all: [first, ...others] });
  } finally {
    await host.close();
  }
}

export function withStagePage<Value>(options: {
  loaded: LoadedOutput;
  scale: RenderScale;
  use: (stagePage: StagePage) => Promise<Outcome<Value, RenderFailure>>;
}): Promise<Outcome<Value, RenderFailure>> {
  return withStagePages({
    ...options,
    pageCount: 1,
    use: (stagePages) => options.use(stagePages.first),
  });
}
