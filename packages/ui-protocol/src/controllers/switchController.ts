import defineUI, { type UIProtocolInit } from "../svelte/defineUI";
import replaceSlot from "../replaceSlot";

export default function switchController<T extends string>(
  selected: () => T | undefined,
  choices: Record<T, UIProtocolInit[] | (() => UIProtocolInit[])>,
) {
  let previous: T | undefined;

  return defineUI({
    component: "Fragment",
    children: [],
    sync(patch) {
      const current = selected();
      if (current === previous) {
        return;
      }
      const choice = current === undefined ? undefined : choices[current];
      const ui = Array.isArray(choice) ? choice : (choice?.() ?? []);
      previous = current;
      replaceSlot(patch, this, ui);
    },
  });
}
