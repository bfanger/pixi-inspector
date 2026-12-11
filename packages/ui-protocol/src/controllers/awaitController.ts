import defineUI from "../svelte/defineUI";

/**
 * Sync the parent as soon as the promise is resolved or rejected.
 */
export default function awaitController(
  promise: Promise<unknown>,
  options?: {
    depth?: number; // defaults to 1 (only the parent)
  },
) {
  if (options?.depth !== undefined && options.depth < 1) {
    throw new Error(`depth must be 1 or higher, got ${options.depth}`);
  }
  let settled = false;
  let synced = false;
  let tick = false;
  promise.finally(() => {
    settled = true;
  });

  return defineUI({
    component: "Refresh",
    props: { interval: 50 },
    value: tick,
    sync(patch) {
      if (synced) {
        return;
      }
      tick = !tick;
      patch.value = tick;
    },
    events: {
      refresh() {
        if (!settled) {
          return 0;
        }
        synced = true;
        return options?.depth ?? 1;
      },
    },
  });
}
