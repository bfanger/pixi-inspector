<script lang="ts">
  import type { Snippet } from "svelte";

  /**
   * In UI-Protocol the Display must poll for the current value of the data/tree.
   *
   * The Refresh component allows:
   *  - The controller tree to specify the interval
   *  - Only requests sync when the Display is visible (raf)
   *  - Restarts the interval timer when the sync is performed.
   *    - Prevents excessive syncs when multiple Refresh nodes sync the same part of the tree
   *    - Prevents queuing syncs, the timer waits until the controller tree was able to respond.
   */
  type Props = {
    /** Time in ms between refreshes */
    interval: number;
    /** The id of the parent to sync, by default it syncs its children */
    syncTarget?: string;
    /** For detecting the refresh, a changed value restarts the timer */
    value: boolean;
    /** Called with the syncTarget when the interval has passed and the Display is visible */
    refresh: (syncTarget?: string) => void;
    children?: Snippet;
  };
  let { interval, syncTarget, value, refresh, children }: Props = $props();

  let timer: number | undefined;

  function poll(current: number) {
    requestAnimationFrame(() => {
      if (current === timer) {
        refresh(syncTarget);
      }
    });
  }
  $effect(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    value; // React to value changes
    if (!interval) {
      console.error("Invalid interval", interval);
    } else {
      timer = window.setTimeout(() => poll(timer!), interval);
      return () => {
        clearTimeout(timer);
        timer = undefined;
      };
    }
  });
</script>

{@render children?.()}
