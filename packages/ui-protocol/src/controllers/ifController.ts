import defineUI, { type UIProtocolInit } from "../svelte/defineUI";
import replaceSlot from "../replaceSlot";

type Falsy = undefined | null | false;
/**
 * Checks if the value is truthy and then use the whenTruthy block else use the whenFalsy block.
 * The whenTruthy block receives a ref object where the value property is the latest truthy value.
 */
export default function ifController<T>(
  getValue: () => T | Falsy,
  whenTruthy: (ref: { value: T }) => UIProtocolInit[],
  whenFalsy: () => UIProtocolInit[] = () => [],
) {
  const ref: { value: T | Falsy } = { value: undefined };
  let previous: boolean | undefined;

  return defineUI({
    component: "Fragment",
    children: [],
    sync(patch) {
      const next = getValue();
      if (next) {
        ref.value = next;
      }
      if (previous === !!next) {
        return;
      }
      const ui = next ? whenTruthy(ref as { value: T }) : whenFalsy();
      previous = !!next;
      replaceSlot(patch, this, ui);
    },
  });
}
