import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * A copy of createBlobURL() in BlobURL.svelte
 */
function createBlobURL(dataURL: string) {
  const comma = dataURL.indexOf(",");
  const type = dataURL.slice(5, comma).replace(";base64", "");
  const bytes = Uint8Array.fromBase64(dataURL.slice(comma + 1));
  return URL.createObjectURL(new Blob([bytes], { type }));
}

describe("BlobURL", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should create a blob url with the decoded data", async () => {
    const createObjectURL = vi.spyOn(URL, "createObjectURL");
    const src = createBlobURL(
      `data:image/png;base64,${btoa("\x00\xffpixels")}`,
    );
    const blob = createObjectURL.mock.calls[0][0] as Blob;

    expect(src).toMatch(/^blob:/);
    expect(blob.type).toBe("image/png");
    expect([...new Uint8Array(await blob.arrayBuffer())].slice(0, 3)).toEqual([
      0, 255, 112,
    ]);
  });
});
