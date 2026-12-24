import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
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
  static size?: [number, number];
  image?: TestImage;
  constructor(width: number, height: number) {
    TestCanvas.size = [width, height];
  }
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

function dataURL(name: string) {
  return `data:image/webp;base64,${btoa(name)}`;
}

describe("blobController", () => {
  let request: BlobRequest;
  let syncTarget: string | undefined = "root";
  const setURL = vi.fn<Parameters<typeof blobController>[1]>(() => syncTarget);
  const receivedURLs = () => setURL.mock.calls.map(([src]) => src);
  const rootSync = vi.fn();
  const display = createTestDisplayTree();
  const root = rootController(() => [blobController(() => request, setURL)], {
    sync: rootSync,
  });
  applyPatch(display, syncTree(root, [], applyValues(root, [])));
  const { path, test: blobURL } = display.slots!.children[0];

  function sync() {
    const patch = syncTree(root, [], applyValues(root, []));
    applyPatch(display, patch);
    return patch;
  }

  function dispatch(type: string, args: TreeValue[]) {
    const event = { path, type, args };
    const patch = applyEvent(root, event, applyValues(root, []));
    applyPatch(display, patch);
    return patch;
  }

  function lastUploadId() {
    return (blobURL.props.upload as { id: string }).id;
  }

  /** Respond to the last upload, unless another id is given */
  function respond(src: string, id = lastUploadId()) {
    dispatch("setURL", [id, src]);
  }

  /** Wait for the encoding and return the data url that was sent */
  async function receive() {
    await new Promise((resolve) => setTimeout(resolve, 20));
    const upload = sentProps(sync()).upload as { dataUrl: string } | undefined;
    return upload?.dataUrl;
  }

  beforeAll(() => {
    vi.stubGlobal("OffscreenCanvas", TestCanvas);
  });
  beforeEach(() => {
    setURL.mockClear();
    rootSync.mockClear();
  });
  afterAll(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should upload the image once as data url", async () => {
    request = { source: createTestImage("a") };
    sync();
    expect(await receive()).toBe(dataURL("a"));
    expect(blobURL.props).toEqual({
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
    request = { source: createTestImage("b") };
    const values = () => sync().value.map(({ value }) => value);
    expect(values()).toEqual([true]);
    expect(values()).toEqual([false]);
    expect(values()).toEqual([true]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    const patch = dispatch("check", []);
    expect(patch.value.map(({ value }) => value)).toEqual([true]);
    expect(sentProps(patch).upload).toEqual({
      id: expect.any(String),
      dataUrl: dataURL("b"),
    });
    const next = sync();
    expect(next.replaceProps).toEqual([]);
    expect(next.mergeProps).toEqual([]);
    expect(next.value.map(({ value }) => value)).toEqual([true]);
  });

  it("should use the result of the callback as sync target", async () => {
    syncTarget = undefined;
    respond("blob:b");
    expect(receivedURLs()).toEqual(["blob:b"]);
    expect(rootSync).not.toHaveBeenCalled();

    request = { source: createTestImage("c") };
    sync();
    await receive();
    rootSync.mockClear();
    syncTarget = "root";
    respond("blob:c");
    expect(receivedURLs()).toEqual(["blob:b", "blob:c"]);
    expect(rootSync).toHaveBeenCalledTimes(1);
  });

  it("should upload a new version and revoke the previous url", async () => {
    const image = createTestImage("d1");
    request = { source: image, version: 1 };
    sync();
    await receive();
    respond("blob:d1");

    for (const version of [2, 3]) {
      image.name = `d${version}`;
      request = { source: image, version };
      sync();
      expect(await receive()).toBe(dataURL(`d${version}`));
      respond(`blob:d${version}`);
      expect(blobURL.props.revoke).toEqual([`blob:d${version - 1}`]);
    }
    expect(receivedURLs()).toEqual(["blob:d1", "blob:d2", "blob:d3"]);
    expect(await receive()).toBeUndefined();
  });

  it("should revoke the url of a previous upload", async () => {
    request = { source: createTestImage("e") };
    sync();
    await receive();
    const previousId = lastUploadId();
    request = { source: createTestImage("f") };
    sync();
    expect(await receive()).toBe(dataURL("f"));
    respond("blob:e", previousId);
    expect(setURL).not.toHaveBeenCalled();
    expect(blobURL.props.revoke).toEqual(["blob:e"]);
    respond("blob:f");
    expect(receivedURLs()).toEqual(["blob:f"]);
    expect(blobURL.props.revoke).toEqual(["blob:d3"]);
  });

  it("should pass the source that belongs to the url", async () => {
    const source = createTestImage("s1");
    request = { source };
    sync();
    await receive();
    request = { source: createTestImage("s2") };
    sync(); // s2 is requested before the url of s1 arrived
    respond("blob:s1");
    expect(setURL.mock.calls).toEqual([["blob:s1", source]]);
    expect(setURL.mock.calls[0][1]).toBe(source);
    await receive();
    respond("blob:f");
  });

  it.each([
    ["VideoFrame", { displayWidth: 4, displayHeight: 3 }],
    [
      "SVGImageElement",
      {
        href: {},
        width: { baseVal: { value: 4 } },
        height: { baseVal: { value: 3 } },
      },
    ],
  ])("should use the size of a %s", async (name, size) => {
    request = { source: { name, ...size } as unknown as CanvasImageSource };
    sync();
    expect(await receive()).toBe(dataURL(name));
    expect(TestCanvas.size).toEqual([4, 3]);
    respond(`blob:${name}`);
    request = { source: createTestImage("f") };
    sync();
    await receive();
    respond("blob:f");
  });

  const image = createTestImage("g1");

  it("should use the url of the latest upload when a newer version is requested", async () => {
    request = { source: image, version: 1 };
    sync();
    await receive();
    image.name = "g2";
    request = { source: image, version: 2 }; // Not synced yet
    respond("blob:g1");
    expect(receivedURLs()).toEqual(["blob:g1"]);
    sync();
    expect(blobURL.props.revoke).toEqual(["blob:f"]);
  });

  it("should use the url of each upload while newer versions are requested", async () => {
    for (const version of [2, 3, 4]) {
      expect(await receive()).toBe(dataURL(`g${version}`));
      image.name = `g${version + 1}`;
      request = { source: image, version: version + 1 }; // Changed before the url arrived
      respond(`blob:g${version}`);
      sync();
      expect(blobURL.props.revoke).toEqual([`blob:g${version - 1}`]);
    }
    expect(receivedURLs()).toEqual(["blob:g2", "blob:g3", "blob:g4"]);
    expect(await receive()).toBe(dataURL("g5"));
  });

  it("should finish the running encode before starting the next one", async () => {
    request = { source: createTestImage("h") };
    sync();
    request = { source: createTestImage("i") }; // while h is being encoded
    sync();
    expect(await receive()).toBe(dataURL("h"));
    expect(await receive()).toBe(dataURL("i"));
    expect(await receive()).toBeUndefined();

    request = { source: createTestImage("j") };
    sync();
    request = undefined; // while j is being encoded
    sync();
    expect(await receive()).toBeUndefined();
    expect(await receive()).toBeUndefined();
  });

  it("should keep uploading frames when the version changes on every sync", async () => {
    const video = createTestImage("frame1");
    request = { source: video, version: 1 };
    sync();
    for (const frame of [2, 3, 4, 5]) {
      video.name = `frame${frame}`;
      request = { source: video, version: frame }; // Next frame while encoding
      expect(await receive()).toBe(dataURL(`frame${frame - 1}`));
      respond(`blob:frame${frame - 1}`);
    }
    expect(receivedURLs()).toEqual([
      "blob:frame1",
      "blob:frame2",
      "blob:frame3",
      "blob:frame4",
    ]);
    expect(await receive()).toBe(dataURL("frame5"));
  });

  it("should not retry when encoding failed", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const broken = createTestImage("broken");
    request = { source: broken, version: 1 };
    sync();
    expect(await receive()).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(await receive()).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);

    broken.name = "fixed";
    request = { source: broken, version: 2 };
    sync();
    expect(await receive()).toBe(dataURL("fixed"));
  });
});
