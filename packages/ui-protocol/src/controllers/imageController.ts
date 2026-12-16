import defineUI from "../svelte/defineUI";

type ImageSource = ImageBitmap | HTMLImageElement | HTMLCanvasElement;
type Entry = { id: string; src?: string };
type Payload =
  { id: string; type: string; data: string } | { id: string; error: string };

const entries = new WeakMap<ImageSource, Entry>();
let autoIncrement = 0;

/**
 * Makes an image from the inspected page available as url in the DevTools.
 *
 * The image is sent once, the ImageCache component responds with a (blob) url, which is remembered per image.
 *
 * @param setURL Is called when the url of the image is available, returns the depth of the sync: 1 = parent, 2 = grandparent, etc.
 */
export default function imageController(
  ref: { value: ImageSource | undefined },
  setURL: (src: string) => number,
) {
  let image: ImageSource | undefined;
  let entry: Entry | undefined;
  let payload: Payload | undefined;
  let job = 0;

  function select(next: ImageSource | undefined) {
    image = next;
    entry = next && lookupEntry(next);
    payload = undefined;
    job++; // Ignore the result of a previous encode()
    if (entry?.src) {
      setURL(entry.src);
    } else if (image) {
      void prepare(image, entry!.id);
    }
  }

  async function prepare(source: ImageSource, id: string) {
    const current = ++job;
    let result: Payload;
    try {
      result = { id, ...(await encode(source)) };
    } catch (err) {
      result = { id, error: err instanceof Error ? err.message : String(err) };
    }
    if (current === job) {
      payload = result; // Is sent in the next sync
    }
  }

  return defineUI({
    component: "ImageCache",
    value: null,
    sync(patch) {
      if (ref.value !== image) {
        select(ref.value);
        if (!image || entry?.src) {
          patch.props = { id: entry?.id };
        }
      }
      if (payload) {
        patch.props = { id: payload.id };
        patch.value = payload;
        payload = undefined;
      }
    },
    events: {
      setURL(id, src) {
        if (!image || !entry || entry.id !== id) {
          return 0; // Response for a previous image
        }
        if (src === null) {
          // No longer in the cache
          entry.src = undefined;
          void prepare(image, id);
          return 0;
        }
        entry.src = src;
        return setURL(src);
      },
    },
  });
}

function lookupEntry(image: ImageSource) {
  let entry = entries.get(image);
  if (!entry) {
    // The random part prevents collisions in the ImageCache after the inspected page is reloaded.
    const id = `${Math.random().toString(16).slice(2)}-${++autoIncrement}`;
    entry = { id };
    entries.set(image, entry);
  }
  return entry;
}

/**
 * Only drawing the image is synchronous, to keep the inspected page responsive.
 */
async function encode(image: ImageSource) {
  // The width & height of an <img> can be affected by css
  const [width, height] =
    "naturalWidth" in image
      ? [image.naturalWidth, image.naturalHeight]
      : [image.width, image.height];
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext("2d")!.drawImage(image, 0, 0);
  // Quality 1 is lossless. In Chrome, WebP blocks the main thread less than PNG.
  const blob = await canvas.convertToBlob({ type: "image/webp", quality: 1 });
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Unable to read image"));
    reader.readAsDataURL(blob);
  });
  return { type: blob.type, data: url.slice(url.indexOf(",") + 1) };
}
