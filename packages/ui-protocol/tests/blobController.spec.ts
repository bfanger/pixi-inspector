import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import blobController from "../src/controllers/blobController";
import rootController from "../src/controllers/rootController";
import { applyEvent, applyPatch, applyValues, syncTree } from "../src/tree-fns";
import type { TreePatchDto, TreeValue } from "../src/types";
import createTestDisplayTree from "./createTestDisplayTree";

type BlobRequest = ReturnType<Parameters<typeof blobController>[0]>;

type TestImage = ImageBitmap & { name: string };

function createTestImage(name: string) {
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

/** The props that were sent in the patch */
function sentProps(patch: TreePatchDto) {
  const props: Record<string, TreeValue> = {};
  for (const [prop, value] of patch.mergeProps[0]?.values ?? []) {
    props[prop] = value;
  }
  return props;
}

function setup(state: { value: BlobRequest }, depth = 1) {
  const setURL = vi.fn<(src: string) => number>(() => depth);
  const rootSync = vi.fn();
  const display = createTestDisplayTree();
  const root = rootController(
    () => [blobController(() => state.value, setURL)],
    { sync: rootSync },
  );

  function sync() {
    const patch = syncTree(root, [], applyValues(root, []));
    applyPatch(display, patch);
    return patch;
  }
  /** The ids of the received uploads */
  const ids: string[] = [];
  /** Respond to the last upload, unless another id is given */
  function respond(src: string, id = ids.at(-1)) {
    const { path } = display.slots!.children[0];
    const event = { path, type: "setURL", args: [id, src] as TreeValue[] };
    const patch = applyEvent(root, event, applyValues(root, []));
    applyPatch(display, patch);
    return patch;
  }
  function check() {
    const { path } = display.slots!.children[0];
    const event = { path, type: "check", args: [] };
    const patch = applyEvent(root, event, applyValues(root, []));
    applyPatch(display, patch);
    return patch;
  }
  function props() {
    return display.slots!.children[0].test.props;
  }
  /** Wait for the encoding and return the data url that was sent */
  async function receive() {
    await new Promise((resolve) => setTimeout(resolve, 20));
    const upload = sentProps(sync()).upload as
      { id: string; dataUrl: string } | undefined;
    if (upload) {
      ids.push(upload.id);
    }
    return upload?.dataUrl;
  }
  /** The urls in the last revoke prop */
  function revoked() {
    sync();
    return (props().revoke as string[] | undefined) ?? [];
  }
  sync();
  return {
    setURL,
    rootSync,
    sync,
    respond,
    check,
    receive,
    revoked,
    props,
    ids,
  };
}

function dataURL(name: string) {
  return `data:image/webp;base64,${btoa(name)}`;
}

describe("blobController", () => {
  beforeEach(() => {
    vi.stubGlobal("OffscreenCanvas", TestCanvas);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should upload the image once as data url", async () => {
    const { sync, receive, setURL, props } = setup({
      value: { source: createTestImage("a") },
    });
    expect(await receive()).toBe(dataURL("a"));
    expect(props()).toEqual({
      upload: { id: expect.any(String), dataUrl: dataURL("a") },
      revoke: [],
    });
    const patch = sync();
    expect(patch.replaceProps).toEqual([]);
    expect(patch.mergeProps).toEqual([]);
    expect(patch.value.map(({ value }) => value)).toEqual([true]); // Resent, but no longer toggling
    expect(setURL).not.toHaveBeenCalled();
  });

  it("should toggle the value until prepared and upload on check", async () => {
    const { sync, check } = setup({ value: { source: createTestImage("a") } });
    const values = () => sync().value.map(({ value }) => value);
    expect(values()).toEqual([false]);
    expect(values()).toEqual([true]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    const patch = check();
    expect(patch.value.map(({ value }) => value)).toEqual([true]);
    expect(sentProps(patch).upload).toEqual({
      id: expect.any(String),
      dataUrl: dataURL("a"),
    });
    const next = sync();
    expect(next.replaceProps).toEqual([]);
    expect(next.mergeProps).toEqual([]);
    expect(next.value.map(({ value }) => value)).toEqual([true]);
  });

  it("should use the result of the callback as sync depth", async () => {
    for (const depth of [0, 1]) {
      const { receive, respond, setURL, rootSync } = setup(
        { value: { source: createTestImage("a") } },
        depth,
      );
      await receive();
      rootSync.mockClear();
      respond("blob:a");
      expect(setURL.mock.calls).toEqual([["blob:a"]]);
      expect(rootSync).toHaveBeenCalledTimes(depth);
    }
  });

  it("should upload a new version and revoke the previous url", async () => {
    const image = createTestImage("a1");
    const state = { value: { source: image, version: 1 } };
    const { receive, respond, setURL, sync, props } = setup(state);
    await receive();
    respond("blob:a1");

    for (const version of [2, 3]) {
      image.name = `a${version}`;
      state.value = { source: image, version };
      sync();
      expect(await receive()).toBe(dataURL(`a${version}`));
      respond(`blob:a${version}`);
      expect(props().revoke).toEqual([`blob:a${version - 1}`]);
    }
    expect(setURL.mock.calls).toEqual([["blob:a1"], ["blob:a2"], ["blob:a3"]]);
    expect(await receive()).toBeUndefined();
  });

  it("should revoke the url of a previous upload", async () => {
    const state = { value: { source: createTestImage("a") } };
    const { receive, respond, setURL, revoked, ids, sync } = setup(state);
    await receive();
    state.value = { source: createTestImage("b") };
    sync();
    expect(await receive()).toBe(dataURL("b"));
    respond("blob:a", ids[0]);
    expect(setURL).not.toHaveBeenCalled();
    respond("blob:b");
    expect(setURL.mock.calls).toEqual([["blob:b"]]);
    expect(revoked()).toEqual(["blob:a"]);
  });

  it("should use the url of the latest upload when a newer version is requested", async () => {
    const image = createTestImage("a");
    const state = { value: { source: image, version: 1 } };
    const { receive, respond, setURL, revoked } = setup(state);
    await receive();
    state.value = { source: image, version: 2 }; // Not synced yet
    respond("blob:a1");
    expect(setURL.mock.calls).toEqual([["blob:a1"]]);
    expect(revoked()).toEqual([]);
  });

  it("should use the url of each upload while newer versions are requested", async () => {
    const image = createTestImage("a1");
    const state = { value: { source: image, version: 1 } };
    const { receive, respond, setURL, sync, props } = setup(state);
    await receive();
    respond("blob:a1");

    for (const version of [2, 3, 4]) {
      image.name = `a${version}`;
      state.value = { source: image, version };
      sync();
      await receive();
      state.value = { source: image, version: version + 1 }; // Changed before the url arrived
      respond(`blob:a${version}`);
      sync();
      expect(props().revoke).toEqual([`blob:a${version - 1}`]);
    }
    expect(setURL.mock.calls).toEqual([
      ["blob:a1"],
      ["blob:a2"],
      ["blob:a3"],
      ["blob:a4"],
    ]);
  });

  it("should finish the running encode before starting the next one", async () => {
    const state: { value: BlobRequest } = {
      value: { source: createTestImage("a") },
    };
    const { receive, sync } = setup(state);
    state.value = { source: createTestImage("b") }; // while a is being encoded
    sync();
    expect(await receive()).toBe(dataURL("a"));
    expect(await receive()).toBe(dataURL("b"));
    expect(await receive()).toBeUndefined();

    state.value = { source: createTestImage("c") };
    sync();
    state.value = undefined; // while c is being encoded
    sync();
    expect(await receive()).toBeUndefined();
    expect(await receive()).toBeUndefined();
  });

  it("should keep uploading frames when the version changes on every sync", async () => {
    const video = createTestImage("f1");
    const state = { value: { source: video, version: 1 } };
    const { receive, respond, setURL } = setup(state);
    for (const frame of [2, 3, 4, 5]) {
      video.name = `f${frame}`;
      state.value = { source: video, version: frame }; // Next frame while encoding
      expect(await receive()).toBe(dataURL(`f${frame - 1}`));
      respond(`blob:f${frame - 1}`);
    }
    expect(setURL.mock.calls).toEqual([
      ["blob:f1"],
      ["blob:f2"],
      ["blob:f3"],
      ["blob:f4"],
    ]);
  });

  it("should not retry when encoding failed", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const image = createTestImage("broken");
    const state = { value: { source: image, version: 1 } };
    const { receive, sync } = setup(state);
    expect(await receive()).toBeUndefined();
    expect(warn).toHaveBeenCalled();
    expect(await receive()).toBeUndefined();

    image.name = "fixed";
    state.value = { source: image, version: 2 };
    sync();
    expect(await receive()).toBe(dataURL("fixed"));
  });
});
