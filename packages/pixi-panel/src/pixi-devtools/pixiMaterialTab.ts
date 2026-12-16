import type { Textures } from "phaser";
import type { Texture } from "pixi.js";
import ifController from "ui-protocol/src/controllers/ifController";
import imageController from "ui-protocol/src/controllers/imageController";
import defineUI from "ui-protocol/src/svelte/defineUI";

export default function pixiMaterialTab(textureRef: {
  value: Texture | Textures.Texture | undefined;
}) {
  const imageRef: Parameters<typeof imageController>[0] = { value: undefined };
  let src: string | undefined;

  return defineUI({
    component: "Fragment",
    children: [
      imageController(imageRef, (url) => {
        src = url;
        return 1;
      }),
      ifController(
        () => src,
        (srcRef) => [
          {
            component: "ImageViewer",
            sync(patch) {
              patch.props = { src: srcRef.value };
            },
          },
        ],
      ),
    ],
    sync() {
      const source = textureRef.value?.source;
      const image = Array.isArray(source)
        ? source[0]?.image // Phaser
        : source?.resource; // Pixi
      if (image !== imageRef.value) {
        src = undefined;
        imageRef.value = image;
      }
    },
  });
}
