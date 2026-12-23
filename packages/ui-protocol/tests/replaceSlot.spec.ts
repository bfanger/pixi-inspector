import { describe, expect, it } from "vitest";
import replaceSlot from "../src/replaceSlot";
import type { UIProtocolInit, UIProtocolPatch } from "../src/svelte/defineUI";
import type { TreeControllerNode } from "../src/types";

const a: UIProtocolInit = { component: "Button", props: { label: "a" } };
const b: UIProtocolInit = { component: "Button", props: { label: "b" } };

function createTestPatch(): UIProtocolPatch<Record<string, unknown>> {
  return { props: {}, replacements: [], appends: [], truncate: {} };
}

describe("replaceSlot", () => {
  it("should append when the slot is empty", () => {
    const patch = createTestPatch();
    replaceSlot(patch, { slots: { children: [] } }, [a, b]);
    expect(patch).toEqual({
      ...createTestPatch(),
      appends: [
        { ...a, slot: "children" },
        { ...b, slot: "children" },
      ],
    });
  });

  it("should replace when the number of nodes stays the same", () => {
    const patch = createTestPatch();
    replaceSlot(patch, { slots: { children: [{}, {}] } }, [a, b]);
    expect(patch).toEqual({
      ...createTestPatch(),
      replacements: [
        { ...a, slot: "children", index: 0 },
        { ...b, slot: "children", index: 1 },
      ],
    });
  });

  it("should replace and append when there are more nodes", () => {
    const patch = createTestPatch();
    replaceSlot(patch, { slots: { children: [{}] } }, [a, b]);
    expect(patch).toEqual({
      ...createTestPatch(),
      replacements: [{ ...a, slot: "children", index: 0 }],
      appends: [{ ...b, slot: "children" }],
    });
  });

  it("should replace and truncate when there are fewer nodes", () => {
    const patch = createTestPatch();
    replaceSlot(patch, { slots: { children: [{}, {}] } }, [a]);
    expect(patch).toEqual({
      ...createTestPatch(),
      replacements: [{ ...a, slot: "children", index: 0 }],
      truncate: { children: 1 },
    });
  });

  it("should truncate to 0 when there are no nodes left", () => {
    const patch = createTestPatch();
    replaceSlot(patch, { slots: { children: [{}] } }, []);
    expect(patch).toEqual({
      ...createTestPatch(),
      truncate: { children: 0 },
    });
  });

  it("should only patch the given slot", () => {
    const target: TreeControllerNode = {
      slots: { children: [{}, {}], toolbar: [{}] },
    };
    const patch = createTestPatch();
    replaceSlot(patch, target, [a], "toolbar");
    expect(patch).toEqual({
      ...createTestPatch(),
      replacements: [{ ...a, slot: "toolbar", index: 0 }],
    });
  });

  it("should append when the slot doesn't exist yet", () => {
    const patch = createTestPatch();
    replaceSlot(patch, { slots: {} }, [a], "toolbar");
    expect(patch).toEqual({
      ...createTestPatch(),
      appends: [{ ...a, slot: "toolbar" }],
    });
  });
});
