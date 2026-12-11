import { describe, expect, it } from "vitest";
import awaitController from "../src/controllers/awaitController";
import rootController from "../src/controllers/rootController";
import { applyEvent, applyPatch, applyValues, syncTree } from "../src/tree-fns";
import createTestDisplayTree from "./createTestDisplayTree";

describe("awaitController", () => {
  it("should sync with the given depth when the promise resolves", async () => {
    const { promise, resolve } = Promise.withResolvers<void>();
    let syncCounter = 0;
    const display = createTestDisplayTree();
    const root = rootController(
      () => [awaitController(promise, { depth: 1 })],
      {
        sync() {
          syncCounter++;
        },
      },
    );
    applyPatch(display, syncTree(root, [], applyValues(root, [])));
    const refreshNode = display.slots!.children[0];

    function simulateRefreshTimer() {
      applyPatch(
        display,
        applyEvent(
          root,
          {
            path: refreshNode.path,
            type: "refresh",
            args: [0],
          },
          applyValues(root, []),
        ),
      );
    }
    expect(syncCounter).toBe(1);

    expect(refreshNode.test).toMatchObject({
      component: "Refresh",
      props: { interval: 50 },
      value: false,
    });

    simulateRefreshTimer();
    expect(syncCounter).toBe(1);

    expect(refreshNode.test).toMatchObject({
      component: "Refresh",
      props: { interval: 50 },
      value: true, // flipped, refreshed in 50ms
    });

    resolve();
    await promise;
    expect(syncCounter).toBe(1);
    simulateRefreshTimer();
    expect(syncCounter).toBe(2);

    expect(refreshNode.test).toMatchObject({
      props: { interval: 50 },
      value: true, // same value, no new timer
    });
  });
});
