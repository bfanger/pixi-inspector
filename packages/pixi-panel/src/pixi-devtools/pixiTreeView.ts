import treeViewController from "ui-protocol/src/controllers/treeViewController";
import type { PixiDevtools, UniversalNode } from "../types";
import ifController from "ui-protocol/src/controllers/ifController";
import blobController from "ui-protocol/src/controllers/blobController";
import defineUI from "ui-protocol/src/svelte/defineUI";
import drawPreview from "./drawPreview";
import { isView3D } from "../pixi-fns";

const win = window as any;

export default function pixiTreeView(
  legacy: PixiDevtools,
  queryRef: { value: string },
) {
  const jumpToRef = { key: undefined as UniversalNode | undefined };
  let previous$pixi: UniversalNode | undefined;
  let preview: { source: OffscreenCanvas; src?: string } | undefined;

  function treeViewOptions(rootRef: { value: UniversalNode }) {
    return {
      id: "pixiTreeView",
      buffer: 10,
      rootRef,
      jumpToRef,
      activate(node: UniversalNode) {
        win.$pixi = node;
        previous$pixi = node;
        return "root";
      },
      ondblclick(node: UniversalNode) {
        // eslint-disable-next-line no-console
        console.log(node);
      },
      onmouseenter(node: UniversalNode) {
        legacy.selection.highlight(node);
        const source = drawPreview(node);
        preview = source && { source };
        return "sceneTree";
      },
      onmouseleave() {
        legacy.selection.highlight(undefined);
        preview = undefined;
        return "sceneTree";
      },
      onkeydown(node: UniversalNode, event: { key: string }) {
        if (event.key === "h" && "visible" in node) {
          node.visible = !node.visible;
          return "pixiTreeView";
        }
      },
      initSlots(node: UniversalNode, parents: UniversalNode[]) {
        return {
          children: [
            defineUI({
              component: "ToggleButton",
              props: {
                icon: "restrict_select_off",
                transparent: true,
                width: 13,
                height: 14,
                hint: "Disable right-click selection",
              },
              events: {
                onclick() {
                  if (legacy.selection.selectable(node)) {
                    legacy.selection.disable(node);
                  } else {
                    legacy.selection.enable(node);
                  }
                  return "pixiTreeView";
                },
              },
              sync(patch) {
                patch.props.icon = legacy.selection.selectable(node)
                  ? "restrict_select_off"
                  : "restrict_select_on";
                patch.props.muted = parents.some(
                  (parent) => !legacy.selection.selectable(parent),
                );
              },
            }),
            ifController(
              () => ("visible" in node ? node : false),
              (ref) => [
                {
                  component: "ToggleButton",
                  props: {
                    icon: "hide_off",
                    transparent: true,
                    width: 15,
                    height: 11,
                  },
                  events: {
                    onclick() {
                      ref.value.visible = !ref.value.visible;
                      return "pixiTreeView";
                    },
                  },
                  sync(patch) {
                    const { visible } = ref.value;
                    patch.props.icon = visible ? "hide_off" : "hide_on";
                    patch.props.hint = visible ? "Hide (h)" : "Show (h)";
                    patch.props.muted = parents.some(
                      (p) => "visible" in p && !p.visible,
                    );
                  },
                },
              ],
            ),
          ],
        };
      },
    } satisfies Partial<
      Parameters<typeof treeViewController<UniversalNode>>[0]
    >;
  }

  function syncTreeViewRow(rootRef: { value: UniversalNode }) {
    return (
      node: UniversalNode,
      props: { label: string; active?: boolean; muted?: boolean },
      parents: UniversalNode[],
    ) => {
      props.label = getLabel(node, rootRef.value);
      props.active = node === win.$pixi;
      if ("visible" in node) {
        props.muted = node.visible
          ? parents.some((p) => "visible" in p && !p.visible)
          : true;
      }
    };
  }

  function sceneGraphTree(rootRef: { value: UniversalNode }) {
    return treeViewController<UniversalNode>({
      ...treeViewOptions(rootRef),
      ...nestedAccessors((node) => getNested(node, rootRef.value)),
      getInitialExpanded: (_node, parents) =>
        parents.length <= 1 || isView3D(parents[0]),
      syncProps: syncTreeViewRow(rootRef),
    });
  }

  function searchResultsTree(rootRef: { value: UniversalNode }) {
    const syncProps = syncTreeViewRow(rootRef);
    type SearchResults = {
      /** Nested nodes that match or contain a match */
      nested: Map<UniversalNode, UniversalNode[]>;
      matches: Set<UniversalNode>;
    };
    function realSearch(query: string) {
      const index: SearchResults = {
        nested: new Map(),
        matches: new Set(),
      };
      function walk(node: UniversalNode): boolean {
        const results = (getNested(node, rootRef.value) ?? []).filter(walk);
        index.nested.set(node, results);
        const match = getLabel(node, rootRef.value)
          .toLowerCase()
          .includes(query);
        if (match) {
          index.matches.add(node);
        }
        return match || results.length !== 0;
      }
      walk(rootRef.value);
      return index;
    }

    let cache: SearchResults | undefined;
    /**
     * Perform only one real search per sync() done.
     */
    function cachedSearch(): SearchResults {
      if (!cache) {
        cache = realSearch(queryRef.value.toLowerCase());
        queueMicrotask(() => {
          cache = undefined;
        });
      }
      return cache;
    }

    return treeViewController<UniversalNode>({
      ...treeViewOptions(rootRef),
      ...nestedAccessors((node) => cachedSearch().nested.get(node)),
      syncProps(node, props, parents) {
        syncProps(node, props, parents);
        props.match = cachedSearch().matches.has(node);
      },
    });
  }

  function cursorPreview() {
    return defineUI({
      id: "cursorPreview",
      component: "Fragment",
      children: [
        ifController(
          () => preview,
          (ref) => [
            blobController(
              () => ref.value,
              (url, source) => {
                if (preview?.source === source) {
                  preview.src = url;
                }
                return "cursorPreview";
              },
            ),
          ],
        ),
        {
          component: "CursorPreview",
          sync(patch) {
            patch.props.src = preview?.src;
          },
        },
      ],
    });
  }

  return ifController(
    () => {
      if (previous$pixi !== win.$pixi) {
        jumpToRef.key = win.$pixi;
        previous$pixi = win.$pixi;
      }
      return legacy.root();
    },
    (rootRef) => [
      {
        id: "sceneTree",
        ...ifController(
          () => queryRef.value !== "",
          () => [searchResultsTree(rootRef), cursorPreview()],
          () => [sceneGraphTree(rootRef), cursorPreview()],
        ),
      },
    ],
    () => [
      {
        component: "Warning",
        props: { icon: "error", message: "No scene detected." },
      },
    ],
  );
}

function getLabel(node: UniversalNode, root: UniversalNode) {
  let className = node.constructor.name;
  if (className === "initialize" && win.Phaser) {
    if ("type" in node && typeof node.type === "string") {
      className = node.type;
    } else {
      for (const key in win.Phaser.GameObjects) {
        if (node.constructor === win.Phaser.GameObjects[key]) {
          className = key;
          break;
        }
      }
    }
  }
  if ("label" in root) {
    if ("label" in node && node.label) {
      if (node.label === "Sprite" || node.label === className) {
        return node.label;
      }
      if (className) {
        return `${className} "${node.label}"`;
      }
      return `"${node.label}"`;
    }
  } else if ("name" in node && node.name) {
    if (className) {
      return `${className} "${node.name}"`;
    }
    return `"${node.name}"`;
  }
  return className || "anonymous";
}

function getNested(
  node: UniversalNode,
  root: UniversalNode,
): UniversalNode[] | undefined {
  if (isView3D(node)) {
    // The 3D scene is not part of the children
    return [node.root, ...node.children];
  }
  if ("children" in node) {
    if ("list" in node.children) {
      return node.children.list;
    }
    return node.children;
  }
  if ("list" in node && Array.isArray(node.list)) {
    return node.list;
  }
  if (node === root && "scenes" in node) {
    return node.scenes;
  }
  if ("emitters" in node) {
    // node is GameObjects.Particles.ParticleEmitterManager (Removed in Phaser 3.60)
    return (node as any).emitters.list as UniversalNode[];
  }
}

/**
 * Create the tree navigation functions based on a nestedOf function
 */
function nestedAccessors(
  nestedOf: (node: UniversalNode) => UniversalNode[] | undefined,
) {
  return {
    getNestedCount(node: UniversalNode) {
      return nestedOf(node)?.length ?? 0;
    },
    getNestedKey(node: UniversalNode, index: number): UniversalNode {
      const nested = nestedOf(node);
      if (!nested) {
        throw new Error("Can't call getNestedKey() on a leaf node");
      }
      const child = nested[index];
      if (!child) {
        throw new Error(`Index ${index} is out of bounds`);
      }
      return child;
    },
    getIndex(parent: UniversalNode, key: UniversalNode): number {
      const children = nestedOf(parent);
      if (!children) {
        throw new Error("Can't call getIndex() on a leaf node");
      }
      return children.indexOf(key);
    },
  };
}
