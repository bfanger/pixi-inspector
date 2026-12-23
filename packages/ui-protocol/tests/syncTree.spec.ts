import { describe, it, expect } from "vitest";
import { applyValues, syncTree } from "../src/tree-fns";
import type { TreeControllerNode, TreeInit } from "../src/types";
import { createTestControllerTree } from "./createTestControllerTree";

describe("syncTree()", () => {
  const [controllerTree, game] = createTestControllerTree();

  it("should append NumberInput connected to a PlayerLocationController", () => {
    const patch = syncTree(controllerTree, [], applyValues(controllerTree, []));
    expect(patch).toMatchInlineSnapshot(`
      {
        "appends": [
          {
            "component": "Refresh",
            "events": [
              {
                "event": "refresh",
              },
            ],
            "path": [
              {
                "index": 0,
                "slot": "children",
              },
            ],
            "props": [
              [
                "interval",
                500,
              ],
              [
                "depth",
                1,
              ],
            ],
            "setValue": undefined,
            "value": false,
          },
          {
            "component": "NumberInput",
            "events": undefined,
            "path": [
              {
                "index": 1,
                "slot": "children",
              },
            ],
            "props": [
              [
                "step",
                1,
              ],
            ],
            "setValue": true,
            "value": 10,
          },
          {
            "component": "Button",
            "events": [
              {
                "event": "onclick",
              },
            ],
            "path": [
              {
                "index": 2,
                "slot": "children",
              },
            ],
            "props": [
              [
                "label",
                "Add 10",
              ],
            ],
            "setValue": undefined,
            "value": undefined,
          },
        ],
        "errors": [],
        "mergeProps": [],
        "replaceProps": [],
        "replacements": [],
        "truncates": [],
        "value": [],
      }
    `);
  });

  it("should report the current x value", () => {
    expect(syncTree(controllerTree, [], applyValues(controllerTree, [])))
      .toMatchInlineSnapshot(`
        {
          "appends": [],
          "errors": [],
          "mergeProps": [],
          "replaceProps": [],
          "replacements": [],
          "truncates": [],
          "value": [
            {
              "path": [
                {
                  "index": 0,
                  "slot": "children",
                },
              ],
              "value": true,
            },
            {
              "path": [
                {
                  "index": 1,
                  "slot": "children",
                },
              ],
              "value": 10,
            },
          ],
        }
      `);
    game.player!.x += 5;
    expect(syncTree(controllerTree, [], applyValues(controllerTree, [])))
      .toMatchInlineSnapshot(`
        {
          "appends": [],
          "errors": [],
          "mergeProps": [],
          "replaceProps": [],
          "replacements": [],
          "truncates": [],
          "value": [
            {
              "path": [
                {
                  "index": 0,
                  "slot": "children",
                },
              ],
              "value": false,
            },
            {
              "path": [
                {
                  "index": 1,
                  "slot": "children",
                },
              ],
              "value": 15,
            },
          ],
        }
      `);
  });

  it("should replace the input with a button", () => {
    game.replace++;
    expect(syncTree(controllerTree, [], applyValues(controllerTree, [])))
      .toMatchInlineSnapshot(`
        {
          "appends": [],
          "errors": [],
          "mergeProps": [],
          "replaceProps": [],
          "replacements": [
            {
              "component": "Button",
              "events": undefined,
              "path": [
                {
                  "index": 1,
                  "slot": "children",
                },
              ],
              "props": [
                [
                  "label",
                  "Replaced 1",
                ],
              ],
              "setValue": undefined,
              "value": undefined,
            },
          ],
          "truncates": [],
          "value": [
            {
              "path": [
                {
                  "index": 0,
                  "slot": "children",
                },
              ],
              "value": true,
            },
          ],
        }
      `);
  });

  it("should truncate the tree", () => {
    game.player = undefined;
    expect(syncTree(controllerTree, [], applyValues(controllerTree, [])))
      .toMatchInlineSnapshot(`
        {
          "appends": [],
          "errors": [],
          "mergeProps": [],
          "replaceProps": [],
          "replacements": [],
          "truncates": [
            {
              "length": 1,
              "path": [],
              "slot": "children",
            },
          ],
          "value": [
            {
              "path": [
                {
                  "index": 0,
                  "slot": "children",
                },
              ],
              "value": false,
            },
          ],
        }
      `);
  });

  it("should apply changed props and appends from the initial sync to the init", () => {
    const tree: TreeControllerNode = {
      slots: { children: [] },
      sync(patch) {
        patch.appends.push(
          {
            ...createTestButton("static"),
            sync(patch) {
              patch.props = { label: "dynamic" };
            },
          },
          {
            component: "Fragment",
            children: [createTestButton("existing")],
            sync(patch) {
              patch.appends.push(createTestButton("appended"));
            },
          },
        );
      },
    };
    expect(syncTree(tree, [], applyValues(tree, []))).toMatchInlineSnapshot(`
      {
        "appends": [
          {
            "component": "Button",
            "events": undefined,
            "path": [
              {
                "index": 0,
                "slot": "children",
              },
            ],
            "props": [
              [
                "label",
                "dynamic",
              ],
            ],
            "setValue": undefined,
            "value": undefined,
          },
          {
            "component": "Fragment",
            "events": undefined,
            "path": [
              {
                "index": 1,
                "slot": "children",
              },
            ],
            "props": [],
            "setValue": undefined,
            "slots": {
              "children": [
                {
                  "component": "Button",
                  "events": undefined,
                  "path": [
                    {
                      "index": 1,
                      "slot": "children",
                    },
                    {
                      "index": 0,
                      "slot": "children",
                    },
                  ],
                  "props": [
                    [
                      "label",
                      "existing",
                    ],
                  ],
                  "setValue": undefined,
                  "value": undefined,
                },
                {
                  "component": "Button",
                  "events": undefined,
                  "path": [
                    {
                      "index": 1,
                      "slot": "children",
                    },
                    {
                      "index": 1,
                      "slot": "children",
                    },
                  ],
                  "props": [
                    [
                      "label",
                      "appended",
                    ],
                  ],
                  "setValue": undefined,
                  "value": undefined,
                },
              ],
            },
            "value": undefined,
          },
        ],
        "errors": [],
        "mergeProps": [],
        "replaceProps": [],
        "replacements": [],
        "truncates": [],
        "value": [],
      }
    `);
  });

  it("should apply replacements from the initial sync to the init", () => {
    const tree: TreeControllerNode = {
      slots: { children: [] },
      sync(patch) {
        patch.appends.push({
          component: "Fragment",
          children: [createTestButton("old")],
          sync(patch) {
            patch.replacements.push({
              ...createTestButton("replaced"),
              index: 0,
            });
          },
        });
      },
    };
    expect(syncTree(tree, [], applyValues(tree, []))).toMatchInlineSnapshot(`
      {
        "appends": [
          {
            "component": "Fragment",
            "events": undefined,
            "path": [
              {
                "index": 0,
                "slot": "children",
              },
            ],
            "props": [],
            "setValue": undefined,
            "slots": {
              "children": [
                {
                  "component": "Button",
                  "events": undefined,
                  "path": [
                    {
                      "index": 0,
                      "slot": "children",
                    },
                    {
                      "index": 0,
                      "slot": "children",
                    },
                  ],
                  "props": [
                    [
                      "label",
                      "replaced",
                    ],
                  ],
                  "setValue": undefined,
                  "value": undefined,
                },
              ],
            },
            "value": undefined,
          },
        ],
        "errors": [],
        "mergeProps": [],
        "replaceProps": [],
        "replacements": [],
        "truncates": [],
        "value": [],
      }
    `);
  });

  it("should apply truncates from the initial sync to the init", () => {
    const tree: TreeControllerNode = {
      slots: { children: [] },
      sync(patch) {
        patch.appends.push({
          component: "Fragment",
          slots: {
            children: [createTestButton("kept"), createTestButton("truncated")],
            removed: [createTestButton("removed")],
          },
          sync(patch) {
            patch.truncate = { children: 1, removed: null };
          },
        });
      },
    };
    expect(syncTree(tree, [], applyValues(tree, []))).toMatchInlineSnapshot(`
      {
        "appends": [
          {
            "component": "Fragment",
            "events": undefined,
            "path": [
              {
                "index": 0,
                "slot": "children",
              },
            ],
            "props": [],
            "setValue": undefined,
            "slots": {
              "children": [
                {
                  "component": "Button",
                  "events": undefined,
                  "path": [
                    {
                      "index": 0,
                      "slot": "children",
                    },
                    {
                      "index": 0,
                      "slot": "children",
                    },
                  ],
                  "props": [
                    [
                      "label",
                      "kept",
                    ],
                  ],
                  "setValue": undefined,
                  "value": undefined,
                },
              ],
            },
            "value": undefined,
          },
        ],
        "errors": [],
        "mergeProps": [],
        "replaceProps": [],
        "replacements": [],
        "truncates": [],
        "value": [],
      }
    `);
  });

  it("should send mutations of patch.props as prop", () => {
    const tree: TreeControllerNode = {
      sync(patch) {
        patch.props.label = "partial";
      },
    };
    const patch = syncTree(tree, [], applyValues(tree, []));
    expect(patch.replaceProps).toEqual([]);
    expect(patch.mergeProps).toEqual([
      { path: [], values: [["label", "partial"]] },
    ]);
  });

  it("should send a replaced patch.props as props", () => {
    const tree: TreeControllerNode = {
      sync(patch) {
        patch.props = { label: "full" };
      },
    };
    const patch = syncTree(tree, [], applyValues(tree, []));
    expect(patch.replaceProps).toEqual([
      { path: [], values: [["label", "full"]] },
    ]);
    expect(patch.mergeProps).toEqual([]);
  });

  it("should send an undefined value in replaced patch.props without a value", () => {
    const tree: TreeControllerNode = {
      sync(patch) {
        patch.props = { label: "full", hint: undefined };
      },
    };
    const patch = syncTree(tree, [], applyValues(tree, []));
    expect(patch.replaceProps).toEqual([
      { path: [], values: [["label", "full"], ["hint"]] },
    ]);
  });

  it("should not send untouched patch.props", () => {
    const tree: TreeControllerNode = { sync() {} };
    const patch = syncTree(tree, [], applyValues(tree, []));
    expect(patch.replaceProps).toEqual([]);
    expect(patch.mergeProps).toEqual([]);
  });

  it("should send a prop set to undefined without a value", () => {
    const tree: TreeControllerNode = {
      sync(patch) {
        patch.props.label = undefined;
      },
    };
    const patch = syncTree(tree, [], applyValues(tree, []));
    expect(patch.mergeProps).toEqual([{ path: [], values: [["label"]] }]);
    expect(JSON.parse(JSON.stringify(patch.mergeProps))).toEqual(
      patch.mergeProps,
    );
  });

  it("should not send props when sync throws", () => {
    const tree: TreeControllerNode = {
      sync(patch) {
        patch.props.label = "partial";
        throw new Error("boom");
      },
    };
    const patch = syncTree(tree, [], applyValues(tree, []));
    expect(patch.replaceProps).toEqual([]);
    expect(patch.mergeProps).toEqual([]);
    expect(patch.errors).toEqual([{ path: [], message: "sync failed: boom" }]);
  });

  it("should not mutate the init props in the initial sync", () => {
    const init = createTestButton("static");
    const tree: TreeControllerNode = {
      slots: { children: [] },
      sync(patch) {
        patch.appends.push({
          ...init,
          sync(patch) {
            patch.props.label = "dynamic";
          },
        });
      },
    };
    const patch = syncTree(tree, [], applyValues(tree, []));
    expect(patch.appends[0]?.props).toEqual([["label", "dynamic"]]);
    expect(init.props).toEqual({ label: "static" });
  });

  it("should send an undefined init prop without a value", () => {
    const tree: TreeControllerNode = {
      slots: { children: [] },
      sync(patch) {
        patch.appends.push({
          component: "Button",
          props: { label: "static", hint: undefined },
        });
      },
    };
    const patch = syncTree(tree, [], applyValues(tree, []));
    expect(patch.appends[0]?.props).toEqual([["label", "static"], ["hint"]]);
    expect(JSON.parse(JSON.stringify(patch.appends))).toEqual(patch.appends);
  });

  it("should send a prop set to undefined in the initial sync without a value", () => {
    const tree: TreeControllerNode = {
      slots: { children: [] },
      sync(patch) {
        patch.appends.push({
          ...createTestButton("static"),
          sync(patch) {
            patch.props.label = undefined;
          },
        });
      },
    };
    const patch = syncTree(tree, [], applyValues(tree, []));
    expect(patch.appends[0]?.props).toEqual([["label"]]);
  });
});

function createTestButton(label: string): TreeInit {
  return { component: "Button", props: { label } };
}
