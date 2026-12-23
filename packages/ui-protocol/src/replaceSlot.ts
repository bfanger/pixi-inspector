import type { UIProtocolInit, UIProtocolPatch } from "./svelte/defineUI";
import type { TreeControllerNode } from "./types";

/**
 * Update the patch: Replace all nodes in the specified slot.
 */
export default function replaceSlot<
  T extends UIProtocolPatch<Record<string, unknown>>,
>(
  patch: T,
  target: TreeControllerNode,
  ui: UIProtocolInit[],
  slot = "children",
) {
  const previousLength = target.slots?.[slot]?.length ?? 0;

  for (let i = 0; i < ui.length; i++) {
    if (i < previousLength) {
      patch.replacements.push({ ...ui[i], slot, index: i });
    } else {
      patch.appends.push({ ...ui[i], slot });
    }
  }
  if (ui.length < previousLength) {
    patch.truncate[slot] = ui.length;
  }
}
