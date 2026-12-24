import defineUI from "../svelte/defineUI";

type BlobRequest = {
  source: Blob | CanvasImageSource;
  version?: number;
};

let autoId = 0;

/**
 * Transfer a file or image from the inspected page to DevTools panel.
 */
export default function blobController(
  getValue: () => BlobRequest | undefined,
  setURL: (src: string, source: BlobRequest["source"]) => string | undefined,
) {
  let active:
    | {
        request: BlobRequest;
        id?: string; // assigned when dataUrl is prepared
        dataUrl?: string; // send during sync
      }
    | undefined;
  let busy = false; // serialize encoding & drawing.
  let uploaded: { id: string; source: BlobRequest["source"] } | undefined; // latest upload sent to the panel
  let lastUrl: string | undefined;
  const revoke: string[] = [];
  let tick = true;

  async function prepare(request: BlobRequest) {
    let blob: Blob;
    if (request.source instanceof Blob) {
      blob = request.source;
    } else {
      try {
        blob = await draw(request.source);
      } catch (err) {
        console.warn(new Error("Drawing image failed", { cause: err }));
        return;
      }
    }
    try {
      const dataUrl = `data:${blob.type};base64,${(await blob.bytes()).toBase64()}`;
      if (isRequestEqual(request, active?.request)) {
        active!.id = `${Math.random().toString(16).slice(2)}-${++autoId}`;
        active!.dataUrl = dataUrl;
      }
    } catch (err) {
      console.warn("Encoding to data url failed", err);
      return;
    }
  }

  return defineUI({
    component: "BlobURL",
    sync(patch) {
      if (busy) {
        tick = !tick;
        patch.value = tick;
        return;
      } else {
        patch.value = tick;
      }
      const next = getValue();
      if (!next) {
        active = undefined; // Drop the result of an encode that is no longer requested
      }
      if (active?.id && active.dataUrl) {
        uploaded = { id: active.id, source: active.request.source };
        patch.props.upload = { id: active.id, dataUrl: active.dataUrl };
        patch.props.revoke = revoke.splice(0);
        active.dataUrl = undefined;
      } else if (revoke.length > 0) {
        patch.props.revoke = revoke.splice(0);
      }
      if (next && !isRequestEqual(next, active?.request)) {
        busy = true;
        active = { request: { ...next } };
        prepare(next).finally(() => {
          busy = false;
        });
      }
    },
    events: {
      setURL(id, src) {
        if (id !== uploaded?.id) {
          revoke.push(src);
          return undefined;
        }
        if (lastUrl) {
          revoke.push(lastUrl);
        }
        lastUrl = src;
        return setURL(src, uploaded.source);
      },
      check() {
        return undefined;
      },
    },
  });
}

async function draw(source: CanvasImageSource) {
  if ("convertToBlob" in source) {
    return await source.convertToBlob({ type: "image/webp", quality: 1 });
  }
  const [width, height] =
    "naturalWidth" in source
      ? [source.naturalWidth, source.naturalHeight]
      : "videoWidth" in source
        ? [source.videoWidth, source.videoHeight]
        : "displayWidth" in source
          ? [source.displayWidth, source.displayHeight] // VideoFrame
          : "href" in source
            ? [source.width.baseVal.value, source.height.baseVal.value] // SVGImageElement
            : [source.width, source.height];
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext("2d")!.drawImage(source, 0, 0);
  return await canvas.convertToBlob({ type: "image/webp", quality: 1 });
}

function isRequestEqual(
  a: BlobRequest | undefined,
  b: BlobRequest | undefined,
) {
  return a?.source === b?.source && a?.version === b?.version;
}
