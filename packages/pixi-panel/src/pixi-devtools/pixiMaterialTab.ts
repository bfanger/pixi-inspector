import type { Textures } from "phaser";
import type { Texture as Pixi8Texture } from "pixi.js";
import ifController from "ui-protocol/src/controllers/ifController";
import blobController from "ui-protocol/src/controllers/blobController";
import defineUI from "ui-protocol/src/svelte/defineUI";

type Emitter = {
  on(event: string, fn: () => void): void;
  off(event: string, fn: () => void): void;
};
type Pixi7Texture = {
  baseTexture: Emitter & {
    resource?: { source?: Blob | CanvasImageSource };
  };
};

let autoId = 0;
const metaMap = new WeakMap<object, { id: string; version: number }>();
const win = window as {
  $pixi?: { texture?: Pixi8Texture | Pixi7Texture | Textures.Texture };
};

export default function pixiMaterialTab() {
  let previousNode: object | undefined;
  let previousImage: Blob | CanvasImageSource | undefined;
  let nodeImages = new WeakSet<object>(); // images used by the selected node
  let src: string | undefined;

  let watched: Emitter | undefined;
  let cancelWatch: (() => void) | undefined;
  const events = ["update", "resize", "loaded"];

  function onUpdate() {
    if (previousImage) {
      resolveMeta(previousImage).version += 1;
    }
  }
  function listenForChanges(emitter: Emitter) {
    for (const event of events) {
      emitter.on(event, onUpdate);
    }
    return () => {
      for (const event of events) {
        emitter.off(event, onUpdate);
      }
    };
  }

  return defineUI({
    id: "material",
    component: "Fragment",
    sync() {
      const node = win.$pixi;
      const texture = node?.texture;
      let image: Blob | CanvasImageSource | undefined;
      let emitter: Emitter | undefined;
      if (texture && "source" in texture) {
        const source = texture.source;
        if (Array.isArray(source)) {
          image = source[0]?.image ?? undefined; // Phaser
        } else {
          image = source?.resource; // Pixi 8
          emitter = source as Emitter;
        }
      } else if (texture && "baseTexture" in texture) {
        image = texture.baseTexture?.resource?.source; // Pixi 7
        emitter = texture.baseTexture;
      }
      if (!image) {
        emitter = undefined;
        src = undefined;
      }
      if (emitter !== watched) {
        cancelWatch?.();
        watched = emitter;
        cancelWatch = emitter && listenForChanges(emitter);
      }
      if (node !== previousNode) {
        nodeImages = new WeakSet();
      }
      if (image) {
        nodeImages.add(image);
      }
      previousNode = node;
      previousImage = image;
    },
    children: [
      blobController(
        () => {
          return (
            previousImage && {
              source: previousImage,
              version: resolveMeta(previousImage).version,
            }
          );
        },
        (url, source) => {
          // When another node was selected, the previous url is revoked but the new one is not available yet
          src = nodeImages.has(source) ? url : undefined;
          return "material";
        },
      ),
      ifController(
        () => src,
        (srcRef) => [
          {
            component: "ImageViewer",
            sync(patch) {
              patch.props.src = srcRef.value;
              patch.props.id = previousNode && resolveMeta(previousNode).id;
            },
          },
        ],
      ),
    ],
  });
}

function resolveMeta(target: object) {
  let meta = metaMap.get(target);
  if (!meta) {
    meta = {
      id: `${Math.random().toString(16).slice(2)}-${++autoId}`,
      version: 1,
    };
    metaMap.set(target, meta);
  }
  return meta;
}
