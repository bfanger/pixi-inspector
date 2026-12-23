import { describe, expect, it } from "vitest";
import rootController from "../src/controllers/rootController";
import switchController from "../src/controllers/switchController";
import { applyPatch, applyValues, syncTree } from "../src/tree-fns";
import createTestDisplayTree from "./createTestDisplayTree";

describe("switchController", () => {
  it("should show the ui of the selected choice", () => {
    let selected: "a" | "b" | undefined;
    const display = createTestDisplayTree();
    const root = rootController(() => [
      switchController(() => selected, {
        a: [{ component: "Button", props: { label: "a" } }],
        b: () => [{ component: "Button", props: { label: "b" } }],
      }),
    ]);

    function getSelectionResult(choice: typeof selected) {
      selected = choice;
      applyPatch(display, syncTree(root, [], applyValues(root, [])));
      return display.slots!.children[0].slots!.children.map(
        (child) => child.test.props.label,
      );
    }

    expect(getSelectionResult(undefined)).toEqual([]);
    expect(getSelectionResult("a")).toEqual(["a"]);
    expect(getSelectionResult("b")).toEqual(["b"]);
    expect(getSelectionResult(undefined)).toEqual([]);
  });
});
