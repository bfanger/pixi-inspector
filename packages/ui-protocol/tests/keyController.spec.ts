import { describe, expect, it } from "vitest";
import keyController from "../src/controllers/keyController";
import rootController from "../src/controllers/rootController";
import { applyPatch, applyValues, syncTree } from "../src/tree-fns";
import type { TreeControllerNode } from "../src/types";
import createTestDisplayTree from "./createTestDisplayTree";

describe("keyController", { concurrent: false }, () => {
  let key: string | undefined;
  let text = "Hello";
  let child: TreeControllerNode;

  const display = createTestDisplayTree();
  const root = rootController(() => [
    keyController(
      () => key,
      (current) => [
        {
          component: "Button",
          sync(patch) {
            patch.props.label = `${current}: ${text}`;
          },
        },
      ],
    ),
  ]);

  function resync() {
    applyPatch(display, syncTree(root, [], applyValues(root, [])));
    return {
      controllers: root.slots!.children[0].slots!.children,
      labels: display.slots!.children[0].slots!.children.map(
        (node) => node.test.props.label,
      ),
    };
  }

  it("should create the ui when the initial key is undefined", () => {
    const { controllers, labels } = resync();
    child = controllers[0];
    expect(labels).toEqual(["undefined: Hello"]);
  });

  it("should keep and sync the children while the key stays the same", () => {
    text = "World";
    const { controllers, labels } = resync();
    expect(controllers[0]).toBe(child);
    expect(labels).toEqual(["undefined: World"]);
  });

  it("should recreate the ui when the key changes", () => {
    key = "a";
    const { controllers, labels } = resync();
    expect(controllers[0]).not.toBe(child);
    expect(labels).toEqual(["a: World"]);
  });
});
