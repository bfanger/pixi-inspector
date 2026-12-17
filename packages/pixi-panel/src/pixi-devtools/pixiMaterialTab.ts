import type { Textures } from "phaser";
import type { Texture, TextureSource } from "pixi.js";
import ifController from "ui-protocol/src/controllers/ifController";
import blobController, {
  type BlobSource,
} from "ui-protocol/src/controllers/blobController";
import defineUI from "ui-protocol/src/svelte/defineUI";

type Meta = {
  id: string;
  version: number;
};

const metaMap = new WeakMap<BlobSource, Meta>();
let autoId = 0;

export default function pixiMaterialTab(textureRef: {
  value: Texture | Textures.Texture | undefined;
}) {
  let image: BlobSource | undefined;
  let src: string | undefined;
  /** The source of the current texture (Pixi only) */
  let watched: TextureSource | undefined;

  function onUpdate() {
    const meta = image && metaMap.get(image);
    if (meta) {
      meta.version += 1;
    }
  }

  function listenForChanges(source: TextureSource | undefined) {
    if (source === watched) {
      return;
    }
    watched?.off("update", onUpdate);
    watched?.off("resize", onUpdate);
    watched = source;
    watched?.on("update", onUpdate);
    watched?.on("resize", onUpdate);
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
              patch.props = { src: srcRef.value, id: meta?.id };
            },
          },
        ],
      ),
    ],
    sync() {
      const source = textureRef.value?.source;
      const next = Array.isArray(source)
        ? source[0]?.image // Phaser
        : source?.resource; // Pixi
      listenForChanges(next && !Array.isArray(source) ? source : undefined);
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
