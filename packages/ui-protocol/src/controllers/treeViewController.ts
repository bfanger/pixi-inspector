import defineUI, { type UIProtocolInit } from "../svelte/defineUI";
import virtualListController from "./virtualListController";

type TreeViewRowInit = Extract<UIProtocolInit, { component: "TreeViewRow" }>;
type TreeViewRowProps = NonNullable<TreeViewRowInit["props"]>;

type Options<T extends WeakKey> = {
  /** Return this id from the callbacks & slots to sync all visible rows */
  id: string;
  buffer: number;
  jumpToRef?: { key: T | undefined };
  focusRef?: { key: T | undefined };
  rootRef: { value: T };
  getNestedCount: (key: T) => number;
  getNestedKey: (key: T, index: number) => T;
  getIndex: (parent: T, key: T) => number;
  getInitialExpanded?: (key: T, parents: T[]) => boolean;
  syncProps: (key: T, props: TreeViewRowProps, parents: T[]) => void;
  activate?: (key: T) => string | undefined;
  ondblclick?: (key: T) => string | undefined;
  onmouseenter?: (key: T) => string | undefined;
  onmouseleave?: (key: T) => string | undefined;
  onkeydown?: (key: T, event: { key: string }) => string | undefined;
  initSlots?: (
    key: T,
    parents: T[],
  ) => Record<string, UIProtocolInit[]> | undefined;
};
export default function treeViewController<T extends WeakKey>(
  options: Options<T>,
) {
  const {
    id,
    rootRef,
    getNestedCount,
    getNestedKey,
    getIndex,
    getInitialExpanded = () => true,
    syncProps,
    jumpToRef: jumpToRefProp,
    focusRef: focusRefProp,
    activate,
    ondblclick,
    onkeydown,
    onmouseenter,
    onmouseleave,
    initSlots,
    ...props
  } = options;
  const parentsStore = new Map<T, T[]>();
  const jumpToIndexRef = { index: undefined as number | undefined };
  type Slice = { total: number; keys: T[] };
  const jumpToRef = jumpToRefProp ?? { key: undefined };
  const focusRef = focusRefProp ?? { key: undefined };
  const expanded = new WeakMap<T, boolean>();

  /**
   * Returns:
   * - undefined: when there is nothing to expand
   * - false: when the node is explicitly collapsed, or not expanded by default
   * - number: The number of nested nodes (1 or more) when the auto or explicitly expanded
   */
  function getExpanded(key: T, parents: T[]) {
    const count = getNestedCount(key);
    if (count === 0) {
      return undefined;
    }
    let toggled = expanded.get(key);
    if (toggled === undefined) {
      toggled = getInitialExpanded(key, parents);
    }
    return toggled && count;
  }

  function getLastVisibleLeaf(branch: T, parents: T[]): T {
    const count = getExpanded(branch, parents);
    if (count) {
      const lastChild = getNestedKey(branch, count - 1);
      return getLastVisibleLeaf(lastChild, [branch, ...parents]);
    }
    return branch;
  }

  /**
   * Executes the fn on the nested keys and when expanded it's nested keys too until a fn() returns true
   * When none of the fn's returned true, walk will return the total length instead of undefined
   */
  function walk(
    key: T,
    fn: (key: T, parents: T[], position: number) => false,
    parents?: T[],
    position?: number,
  ): number;
  function walk(
    key: T,
    fn: (key: T, parents: T[], position: number) => boolean,
    parents?: T[],
    position?: number,
  ): number | undefined;
  function walk(
    key: T,
    fn: (key: T, parents: T[], position: number) => boolean,
    parents: T[] = [],
    position = 0,
  ): number | undefined {
    const count = getExpanded(key, parents);
    if (count) {
      const nestedParents = [key, ...parents]; // shared by all children
      for (let i = 0; i < count; i++) {
        const nestedKey = getNestedKey(key, i);
        if (fn(nestedKey, nestedParents, position)) {
          return undefined;
        }
        position += 1;
        const result = walk(nestedKey, fn, nestedParents, position);
        if (result === undefined) {
          return;
        }
        position = result;
      }
    }
    return position;
  }

  function getParentsFor(
    key: T,
    branch = rootRef.value,
    parents: T[] = [],
  ): T[] | undefined {
    if (branch === key) {
      return parents;
    }
    const count = getNestedCount(branch);
    for (let i = 0; i < count; i++) {
      const nestedKey = getNestedKey(branch, i);
      const result = getParentsFor(key, nestedKey, [branch, ...parents]);
      if (result) {
        return result;
      }
    }
    return undefined;
  }

  function getKeys(offset: number, count: number): Slice {
    if (jumpToRef.key !== undefined) {
      const parents = getParentsFor(jumpToRef.key) ?? [];
      for (const parent of parents) {
        expanded.set(parent, true);
      }
    }

    const keys: T[] = [];
    parentsStore.clear();
    const total = walk(
      rootRef.value,
      (key: T, parents: T[], position: number) => {
        if (position >= offset && position < offset + count) {
          parentsStore.set(key, parents);
          keys.push(key);
        }
        if (jumpToRef.key === key) {
          jumpToIndexRef.index = position;
        }
        return false;
      },
    );
    jumpToRef.key = undefined;
    return { total, keys };
  }

  const virtualList = virtualListController({
    ...props,
    itemSize: 20,
    variant: "striped",
    jumpToRef: jumpToIndexRef,
    getKeys,
    render(key) {
      const parents = parentsStore.get(key) ?? [];
      const depth = parents.length;
      return defineUI({
        component: "TreeViewRow",
        props: { indent: depth - 1, label: "", active: false },
        slots: initSlots?.(key, parents),
        events: {
          onclick: () => activate?.(key),
          ondblclick: () => ondblclick?.(key),
          onmouseenter: () => onmouseenter?.(key),
          onmouseleave: () => onmouseleave?.(key),
          setExpanded(value) {
            expanded.set(key, value);
            return id;
          },
          onkeydown(event) {
            let syncTarget = onkeydown?.(key, event);
            const parents = parentsStore.get(key);
            if (!parents) {
              return;
            }
            const parent = parents[0];
            const index = getIndex(parent, key);
            let targetKey: T | undefined;
            if (event.key === "ArrowUp") {
              if (index === 0) {
                targetKey = parent;
              } else {
                const sibling = getNestedKey(parent, index - 1);
                targetKey = getLastVisibleLeaf(sibling, parents);
              }
            } else if (event.key === "ArrowDown") {
              let next = false;
              walk(rootRef.value, (branch) => {
                if (next) {
                  targetKey = branch;
                  return true;
                }
                if (branch === key) {
                  next = true;
                }
                return false;
              });
            } else if (event.key === "ArrowLeft") {
              if (parents !== undefined && getExpanded(key, parents)) {
                expanded.set(key, false);
                return id;
              } else {
                targetKey = parent;
              }
            } else if (event.key === "ArrowRight") {
              const parents = parentsStore.get(key);
              if (
                parents !== undefined &&
                getExpanded(key, parents) === false
              ) {
                expanded.set(key, true);
                return id;
              } else if (getNestedCount(key) > 0) {
                targetKey = getNestedKey(key, 0);
              }
            }
            if (targetKey && targetKey !== rootRef.value) {
              focusRef.key = targetKey;
              jumpToRef.key = targetKey;
              const activated = activate?.(targetKey);
              syncTarget ??= activated ?? id;
            }
            return syncTarget;
          },
        },
        sync(patch) {
          const parents = parentsStore.get(key) ?? [];
          const count = getExpanded(key, parents);
          const autofocus = key === focusRef.key || undefined;
          patch.props.expanded = typeof count === "number" ? true : count;
          patch.props.autofocus = autofocus;
          if (autofocus) {
            focusRef.key = undefined;
          }
          syncProps(key, patch.props, parents);
        },
      });
    },
  });
  return defineUI({ id, ...virtualList });
}
