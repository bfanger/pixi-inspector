let cache: Detected | undefined;

type VersionInfo = {
  engine?: string;
  major?: number;
};
export default function getVersion(): VersionInfo {
  if (!cache) {
    cache = detectEngine();
    if (cache.engine) {
      // Augment info with version info
      let version: string;
      if (cache.engine === "phaser") {
        version = getGlobal("Phaser")?.VERSION;
      } else {
        version = getGlobal("PIXI")?.VERSION;
      }
      const major = Number.parseInt(version, 10);
      if (major && !Number.isNaN(major)) {
        cache.major = major;
        cache.resolved = true;
      } else if (cache.engine === "phaser") {
        cache.resolved = true;
      } else if (cache.engine === "pixi") {
        const renderer = cache.renderer as
          | { lastObjectRendered?: unknown; _lastObjectRendered?: unknown }
          | undefined;
        cache.stage ??=
          renderer?.lastObjectRendered ?? renderer?._lastObjectRendered;
        if (cache.stage) {
          cache.resolved = true;
        }
        const stage = cache.stage as
          { getLocalBounds?: () => object } | undefined;
        if (typeof stage?.getLocalBounds === "function") {
          cache.major = "containsPoint" in stage.getLocalBounds() ? 8 : 7;
        }
      }
    }
    if (!cache.resolved) {
      // retry next sync
      queueMicrotask(() => {
        cache = undefined;
      });
    } else {
      setTimeout(() => {
        cache = undefined;
      }, 5_000);
    }
  }
  return cache;
}

type Detected = VersionInfo & {
  resolved?: true;
  stage?: unknown;
  renderer?: unknown;
};
function detectEngine(): Detected {
  const stage = getGlobal("__PIXI_STAGE__");
  if (stage) {
    return { engine: "pixi", stage };
  }
  const app = getGlobal("__PIXI_APP__");
  if (app) {
    return {
      engine: "pixi",
      stage: app.stage,
      renderer: app.renderer,
    };
  }
  const devtools = getGlobal("__PIXI_DEVTOOLS__");
  if (devtools?.app) {
    return {
      engine: "pixi",
      stage: devtools.app.stage,
      renderer: devtools.app.renderer,
    };
  }
  const game = getGlobal("__PHASER_GAME__") ?? getGlobal("PHASER_GAME");
  if (game) {
    return {
      engine: "phaser",
      renderer: game.renderer,
    };
  }
  const patchedStage = getGlobal("__PATCHED_RENDERER_STAGE__");
  if (patchedStage) {
    return {
      engine: "pixi",
      stage: patchedStage,
      renderer: getGlobal("__PATCHED_RENDERER__"),
    };
  }
  const wrapper = getGlobal("__PIXI_DEVTOOLS_WRAPPER__");
  if (wrapper?.stage) {
    return {
      engine: "pixi",
      stage: wrapper.stage,
      renderer: wrapper.renderer,
    };
  }
  if (devtools?.stage) {
    return {
      engine: "pixi",
      stage: devtools.stage,
      renderer: devtools.renderer,
    };
  }
  const renderer = getGlobal("__PIXI_RENDERER__");
  if (renderer) {
    return { engine: "pixi", renderer };
  }
  const patched = getGlobal("__PATCHED_RENDERER__");
  if (patched) {
    return { engine: "pixi", renderer: patched };
  }
  if (wrapper?.renderer) {
    return {
      engine: "pixi",
      renderer: wrapper.renderer,
    };
  }
  if (devtools?.renderer) {
    return {
      engine: "pixi",
      renderer: devtools.renderer,
    };
  }
  return {};
}

function getGlobal(varname: string): any {
  return (window as any)[varname];
}
