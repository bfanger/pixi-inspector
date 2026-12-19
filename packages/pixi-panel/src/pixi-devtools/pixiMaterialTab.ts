import type { Textures } from "phaser";
import type { Texture as Pixi8Texture } from "pixi.js";
import ifController from "ui-protocol/src/controllers/ifController";
import blobController, {
  type BlobSource,
} from "ui-protocol/src/controllers/blobController";
import defineUI from "ui-protocol/src/svelte/defineUI";

type Emitter = {
  on(event: string, fn: () => void): void;
  off(event: string, fn: () => void): void;
};
type Pixi7Texture = {
  baseTexture: Emitter & {
    resource?: { source?: BlobSource };
  };
};

type Meta = {
  id: string;
  version: number;
};

const metaMap = new WeakMap<BlobSource, Meta>();
let autoId = 0;

export default function pixiMaterialTab(textureRef: {
  value: Pixi8Texture | Pixi7Texture | Textures.Texture | undefined;
}) {
  let image: BlobSource | undefined;
  let src: string | undefined;

  let watched: Emitter | undefined;
  let cancelWatch: (() => void) | undefined;
  const events = ["update", "resize", "loaded"];

  function onUpdate() {
    const meta = image && metaMap.get(image);
    if (meta) {
      meta.version += 1;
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
    component: "Fragment",
    children: [
      blobController(
        () => {
          const meta = image && metaMap.get(image);
          return image && meta && { source: image, version: meta.version };
        },
        (url) => {
          src = url;
          return 1;
        },
      ),
      ifController(
        () => src,
        (srcRef) => [
          {
            component: "ImageViewer",
            sync(patch) {
              const meta = image && metaMap.get(image);
              patch.props.src = srcRef.value;
              patch.props.id = meta?.id;
            },
          },
        ],
      ),
    ],
    sync() {
      const texture = textureRef.value;
      let next: BlobSource | undefined;
      let emitter: Emitter | undefined;
      if (texture && "source" in texture) {
        const source = texture.source;
        if (Array.isArray(source)) {
          next = source[0]?.image ?? undefined; // Phaser
        } else {
          next = source?.resource; // Pixi 8
          emitter = source as Emitter;
        }
      } else if (texture && "baseTexture" in texture) {
        next = texture.baseTexture?.resource?.source; // Pixi 7
        emitter = texture.baseTexture;
      }
      if (!next) {
        emitter = undefined;
      }
      if (emitter !== watched) {
        cancelWatch?.();
        watched = emitter;
        cancelWatch = emitter && listenForChanges(emitter);
      }
      if (next !== image) {
        image = next;
        src = undefined;
        if (next && !metaMap.has(next)) {
          metaMap.set(next, {
            id: `${Math.random().toString(16).slice(2)}-${++autoId}`,
            version: 1,
          });
        }
      }
    },
  });
}
