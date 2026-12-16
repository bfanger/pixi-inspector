import { afterEach, describe, expect, it, vi } from "vitest";
import { addImage, getImage } from "../src/svelte/ImageCache.svelte";

describe("ImageCache", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should create a blob url with the decoded data", async () => {
    const createObjectURL = vi.spyOn(URL, "createObjectURL");
    const src = addImage("decode", "image/png", btoa("\x00\xffpixels"));
    const blob = createObjectURL.mock.calls[0][0] as Blob;

    expect(src).toMatch(/^blob:/);
    expect(blob.type).toBe("image/png");
    expect([...new Uint8Array(await blob.arrayBuffer())].slice(0, 3)).toEqual([
      0, 255, 112,
    ]);
  });

  it("should reuse the url for a known id", () => {
    const src = addImage("reuse", "image/png", btoa("a"));
    expect(addImage("reuse", "image/png", btoa("a"))).toBe(src);
    expect(getImage("reuse")).toBe(src);
    expect(getImage("unknown")).toBeUndefined();
  });

  it("should evict and revoke the least recently used image", () => {
    const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL");
    const srcs: string[] = [];
    for (let i = 0; i < 100; i++) {
      srcs.push(addImage(`lru-${i}`, "image/png", btoa("a")));
    }
    revokeObjectURL.mockClear();
    getImage("lru-0"); // lru-1 is now the least recently used
    addImage("lru-100", "image/png", btoa("a"));

    expect(revokeObjectURL.mock.calls).toEqual([[srcs[1]]]);
    expect(getImage("lru-0")).toBe(srcs[0]);
    expect(getImage("lru-1")).toBeUndefined();
  });
});
