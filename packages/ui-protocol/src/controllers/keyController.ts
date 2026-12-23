import defineUI, { type UIProtocolInit } from "../svelte/defineUI";
import replaceSlot from "../replaceSlot";

/**
 * Recreates the ui when the key changes, based on strict equality (===).
 */
export default function keyController<T>(
  getKey: () => T,
  getUI: (key: T) => UIProtocolInit[],
) {
  let previous: T | symbol = Symbol("initial");

  return defineUI({
    component: "Fragment",
    children: [],
    sync(patch) {
      const key = getKey();
      if (key === previous) {
        return;
      }
      previous = key;
      replaceSlot(patch, this, getUI(key));
    },
  });
}
