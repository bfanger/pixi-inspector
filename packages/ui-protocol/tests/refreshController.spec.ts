import { describe, expect, it, vi } from "vitest";
import refreshController from "../src/controllers/refreshController";
import rootController from "../src/controllers/rootController";
import { applyEvent, applyPatch, applyValues, syncTree } from "../src/tree-fns";
import createTestDisplayTree from "./createTestDisplayTree";

describe("refreshController", () => {
  const synced = { root: 0, box: 0, child: 0, sibling: 0 };
  const refresh = vi.fn(() => undefined);
  const display = createTestDisplayTree();
  const root = rootController(
    () => [
      {
        id: "box",
        component: "Box",
        sync() {
          synced.box++;
        },
        children: [
          refreshController({
            interval: 100,
            children: [
              {
                component: "Fragment",
                sync() {
                  synced.child++;
                },
              },
            ],
          }),
          refreshController({ interval: 200, syncTarget: "box" }),
          refreshController({ interval: 300, refresh }),
          {
            component: "Fragment",
            sync() {
              synced.sibling++;
            },
          },
        ],
      },
    ],
    {
      sync() {
        synced.root++;
      },
    },
  );
  applyPatch(display, syncTree(root, [], applyValues(root, [])));
  const [withChildren, withTarget, withHandler] =
    display.slots!.children[0].slots!.children;

  function simulateRefreshTimer({ path, test }: typeof withChildren) {
    const syncTarget = test.props.syncTarget ?? null; // JSON converts undefined to null
    const event = { path, type: "refresh", args: [syncTarget] };
    applyPatch(display, applyEvent(root, event, applyValues(root, [])));
  }

  it("should sync once on creation", () => {
    expect(synced).toEqual({ root: 1, box: 1, child: 1, sibling: 1 });
    expect(withChildren.test).toMatchObject({
      component: "Refresh",
      props: { interval: 100 },
      value: false,
    });
    expect(withChildren.slots!.children).toHaveLength(1);
  });

  it("should only sync its children by default", () => {
    simulateRefreshTimer(withChildren);
    expect(synced).toEqual({ root: 1, box: 1, child: 2, sibling: 1 });
    expect(withChildren.test.value).toBe(true); // flipped, restarts the timer
    expect(withTarget.test.value).toBe(false);
  });

  it("should sync the parent with the target id", () => {
    simulateRefreshTimer(withTarget);
    expect(synced).toEqual({ root: 1, box: 2, child: 3, sibling: 2 });
  });

  it("should only restart its own timer when the refresh handler returns undefined", () => {
    const before = [withChildren.test.value, withHandler.test.value];
    simulateRefreshTimer(withHandler);
    expect(refresh.mock.calls).toEqual([[undefined]]); // not null
    expect(synced).toEqual({ root: 1, box: 2, child: 3, sibling: 2 });
    expect([withChildren.test.value, withHandler.test.value]).toEqual([
      before[0],
      !before[1],
    ]);
  });
});
