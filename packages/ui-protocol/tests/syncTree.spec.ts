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
            "props": {
              "depth": 1,
              "interval": 500,
            },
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
            "props": {
              "step": 1,
            },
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
            "props": {
              "label": "Add 10",
            },
            "setValue": undefined,
            "value": undefined,
          },
        ],
        "errors": [],
        "props": [],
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
          "props": [],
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
          "props": [],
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
          "props": [],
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
              "props": {
                "label": "Replaced 1",
              },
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
          "props": [],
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
            ...createButton("static"),
            sync(patch) {
              patch.props = { label: "dynamic" };
            },
          },
          {
            component: "Fragment",
            children: [createButton("existing")],
            sync(patch) {
              patch.appends.push(createButton("appended"));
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
            "props": {
              "label": "dynamic",
            },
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
            "props": {},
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
                  "props": {
                    "label": "existing",
                  },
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
                  "props": {
                    "label": "appended",
                  },
                  "setValue": undefined,
                  "value": undefined,
                },
              ],
            },
            "value": undefined,
          },
        ],
        "errors": [],
        "props": [],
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
          children: [createButton("old")],
          sync(patch) {
            patch.replacements.push({
              ...createButton("replaced"),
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
            "props": {},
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
                  "props": {
                    "label": "replaced",
                  },
                  "setValue": undefined,
                  "value": undefined,
                },
              ],
            },
            "value": undefined,
          },
        ],
        "errors": [],
        "props": [],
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
            children: [createButton("kept"), createButton("truncated")],
            removed: [createButton("removed")],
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
            "props": {},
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
                  "props": {
                    "label": "kept",
                  },
                  "setValue": undefined,
                  "value": undefined,
                },
              ],
            },
            "value": undefined,
          },
        ],
        "errors": [],
        "props": [],
        "replacements": [],
        "truncates": [],
        "value": [],
      }
    `);
  });
});

function createButton(label: string): TreeInit {
  return { component: "Button", props: { label } };
}
