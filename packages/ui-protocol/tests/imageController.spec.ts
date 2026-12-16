import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import imageController from "../src/controllers/imageController";
import rootController from "../src/controllers/rootController";
import { applyEvent, applyPatch, applyValues, syncTree } from "../src/tree-fns";
import type { TreeValue } from "../src/types";
import createTestDisplayTree from "./createTestDisplayTree";

type TestImage = ImageBitmap & { name: string };

function createImage(name: string) {
  return { name, width: 1, height: 1 } as TestImage;
}

class TestCanvas {
  image?: TestImage;
  getContext() {
    return {
      drawImage: (image: TestImage) => {
        if (image.name === "broken") {
          throw new Error("Image is broken");
        }
        this.image = image;
      },
    };
  }
  convertToBlob({ type }: { type: string }) {
    return Promise.resolve(new Blob([this.image!.name], { type }));
  }
}

class TestFileReader {
  result?: string;
  onload?: () => void;
  readAsDataURL(blob: Blob) {
    void blob.text().then((text) => {
      this.result = `data:${blob.type};base64,${btoa(text)}`;
      this.onload?.();
    });
  }
}

function setup(ref: { value: ImageBitmap | undefined }, depth = 1) {
  const setURL = vi.fn((_: string) => depth);
  const rootSync = vi.fn();
  const display = createTestDisplayTree();
  const root = rootController(() => [imageController(ref, setURL)], {
    sync: rootSync,
  });

  function sync() {
    const patch = syncTree(root, [], applyValues(root, []));
    applyPatch(display, patch);
    return patch;
  }
  function respond(...args: TreeValue[]) {
    const { path } = display.slots!.children[0];
    const event = { path, type: "setURL", args };
    const patch = applyEvent(root, event, applyValues(root, []));
    applyPatch(display, patch);
    return patch;
  }
  /** Wait for the encoding and return the value that was sent */
  async function receive() {
    await new Promise((resolve) => setTimeout(resolve, 20));
    return sync().value[0]?.value as
      { id: string; type: string; data: string; error?: string } | undefined;
  }
  sync();
  return { setURL, rootSync, display, sync, respond, receive };
}

describe("imageController", () => {
  beforeEach(() => {
    vi.stubGlobal("OffscreenCanvas", TestCanvas);
    vi.stubGlobal("FileReader", TestFileReader);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should send the image once", async () => {
    const { display, sync, receive, setURL } = setup({
      value: createImage("a"),
    });
    expect(display.slots!.children[0].test).toMatchObject({
      component: "ImageCache",
      value: null,
    });
    const value = await receive();
    expect(value).toMatchObject({ type: "image/webp", data: btoa("a") });
    expect(display.slots!.children[0].test.props).toEqual({ id: value!.id });
    expect(sync()).toMatchObject({ value: [], props: [] });
    expect(setURL).not.toHaveBeenCalled();
  });

  it("should use the result of the callback as sync depth", async () => {
    for (const depth of [0, 1]) {
      const { receive, respond, setURL, rootSync } = setup(
        { value: createImage("a") },
        depth,
      );
      const { id } = (await receive())!;
      rootSync.mockClear();
      respond(id, "blob:a");
      expect(setURL.mock.calls).toEqual([["blob:a"]]);
      expect(rootSync).toHaveBeenCalledTimes(depth);
    }
  });

  it("should remember the url per image", async () => {
    const a = createImage("a");
    const ref: { value: ImageBitmap | undefined } = { value: a };
    const { receive, respond, setURL } = setup(ref);
    const { id } = (await receive())!;
    respond(id, "blob:a");

    ref.value = createImage("b");
    const b = (await receive()) ?? (await receive());
    expect(b!.data).toBe(btoa("b"));
    expect(b!.id).not.toBe(id);
    respond(b!.id, "blob:b");

    ref.value = a;
    expect(await receive()).toBeUndefined();
    expect(await receive()).toBeUndefined();
    ref.value = undefined;
    await receive();
    expect(setURL.mock.calls).toEqual([["blob:a"], ["blob:b"], ["blob:a"]]);

    // Another controller
    const other = setup({ value: a });
    expect(other.setURL.mock.calls).toEqual([["blob:a"]]);
    expect(other.display.slots!.children[0].test.props).toEqual({ id });
  });

  it("should resend when the image is not in the cache", async () => {
    const { receive, respond } = setup({ value: createImage("a") });
    const first = await receive();
    respond(first!.id, "blob:a");
    respond(first!.id, null);
    expect(await receive()).toEqual(first);
  });

  it("should ignore results & responses for a previous image", async () => {
    const ref = { value: createImage("a") };
    const { receive, respond, sync, setURL } = setup(ref);
    const { id } = (await receive())!;
    ref.value = createImage("b");
    sync();
    respond(id, "blob:a");
    expect(setURL).not.toHaveBeenCalled();

    ref.value = createImage("c"); // while b is being encoded
    sync();
    expect((await receive())!.data).toBe(btoa("c"));
    expect(await receive()).toBeUndefined();
  });

  it("should send the error when encoding failed", async () => {
    const { receive, setURL } = setup({ value: createImage("broken") });
    expect(await receive()).toMatchObject({ error: "Image is broken" });
    expect(await receive()).toBeUndefined();
    expect(setURL).not.toHaveBeenCalled();
  });
});
