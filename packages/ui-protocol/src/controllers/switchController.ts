import defineUI, { type UIProtocolInit } from "../svelte/defineUI";

export default function switchController<T extends string>(
  selected: () => T | undefined,
  choices: Record<T, UIProtocolInit | (() => UIProtocolInit)>,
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
      if (choice) {
        const ui: UIProtocolInit =
          typeof choice === "function" ? choice() : choice;
        if (this.slots?.children.length === 0) {
          patch.appends.push(ui);
        } else {
          patch.replacements.push({
            ...ui,
            index: 0,
          });
        }
      } else if (this.slots?.children.length === 1) {
        patch.truncate.children = 0;
      }
      previous = current;
    },
  });
}
