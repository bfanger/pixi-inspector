import defineUI, { type UIProtocolInit } from "../svelte/defineUI";

type RefreshInit = Extract<UIProtocolInit, { component: "Refresh" }>;

type RefreshOptions = RefreshInit["props"] & {
  /** Augment the sync to change the interval and/or syncTarget */
  sync?: RefreshInit["sync"];
  /** Return a syncTarget dynamically */
  refresh?: (configuredSyncTarget: string | undefined) => string | undefined;
  children?: RefreshInit["children"];
};

/**
 * Sync the children (or the parent with the syncTarget id) at the specified interval.
 */
export default function refreshController({
  sync,
  refresh,
  children,
  ...props
}: RefreshOptions) {
  let tick = true;

  return defineUI({
    component: "Refresh",
    props,
    sync(patch) {
      tick = !tick;
      patch.value = tick;
      sync?.call(this, patch);
    },
    events: {
      refresh(configuredSyncTarget) {
        const syncTarget = configuredSyncTarget ?? undefined;
        return refresh ? refresh(syncTarget) : syncTarget;
      },
    },
    children,
  });
}
