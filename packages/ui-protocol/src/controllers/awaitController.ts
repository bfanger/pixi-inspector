import defineUI from "../svelte/defineUI";

/**
 * Sync the syncTarget as soon as the promise is resolved or rejected.
 */
export default function awaitController(
  promise: Promise<unknown>,
  syncTarget: string,
) {
  let settled = false;
  let synced = false;
  let tick = true;
  promise.finally(() => {
    settled = true;
  });

  return defineUI({
    component: "Refresh",
    props: { interval: 50 },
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
          return undefined;
        }
        synced = true;
        return syncTarget;
      },
    },
  });
}
