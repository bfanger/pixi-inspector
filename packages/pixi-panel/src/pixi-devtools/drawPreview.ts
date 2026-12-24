import type { Container3D } from "@pixi/3d";
import type { Container } from "pixi.js";
import type { UniversalNode } from "../types";

/**
 * Draw the sprite on a scaled down canvas.
 */
export default function drawPreview(
  node: UniversalNode,
): OffscreenCanvas | undefined {
  try {
    const canvas = new OffscreenCanvas(96, 96);
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    const drawRegion: DrawRegionFn = (
      image,
      x,
      y,
      width,
      height,
      rotate = 0,
    ) => {
      const scale = Math.min(1, canvas.width / Math.max(width, height));
      const [w, h] = rotate % 4 === 2 ? [height, width] : [width, height];
      ctx.translate((w * scale) / 2, (h * scale) / 2);
      ctx.rotate((-rotate * Math.PI) / 4);
      ctx.scale(scale, scale);
      ctx.drawImage(
        image,
        x,
        y,
        width,
        height,
        -width / 2,
        -height / 2,
        width,
        height,
      );
    };

    const result =
      "worldTransform" in node
        ? drawPixiPreview(node, drawRegion)
        : drawPhaserPreview(node, drawRegion);
    if (!result) {
      return undefined;
    }
    return canvas;
  } catch {
    return undefined;
  }
}

type DrawRegionFn = (
  image: CanvasImageSource,
  x: number,
  y: number,
  width: number,
  height: number,
  /** Rotation in the atlas, in steps of 45 degrees */
  rotate?: number,
) => void;

function drawPixiPreview(
  node: Container | Container3D,
  drawRegion: DrawRegionFn,
): boolean {
  if (!("texture" in node)) {
    return false;
  }
  const texture = node.texture as
    | {
        frame?: { x: number; y: number; width: number; height: number };
        rotate?: number;
        source?: { resource?: CanvasImageSource; resolution: number };
        baseTexture?: {
          resource?: { source?: CanvasImageSource }; // Pixi 5, 6 & 7
          source?: CanvasImageSource; // Pixi 2, 3 & 4
          resolution: number;
        };
      }
    | undefined;
  if (!texture?.frame) {
    return false;
  }
  const { source, frame, rotate = 0 } = texture;
  const baseTexture = "source" in texture ? undefined : texture.baseTexture;
  const image =
    source?.resource ?? baseTexture?.resource?.source ?? baseTexture?.source;
  if (!image) {
    return false;
  }
  const resolution = (source ?? baseTexture)?.resolution ?? 1;
  drawRegion(
    image,
    frame.x * resolution,
    frame.y * resolution,
    frame.width * resolution,
    frame.height * resolution,
    rotate,
  );
  return true;
}

function drawPhaserPreview(
  node: Exclude<UniversalNode, Container | Container3D>,
  drawRegion: DrawRegionFn,
) {
  if (!("frame" in node) || !node.frame) {
    return false;
  }
  const frame = node.frame;
  const image = frame.source?.image as CanvasImageSource | null | undefined;
  if (!image) {
    return false;
  }
  const { cutX: x, cutY: y, cutWidth, cutHeight, rotated } = frame;
  if (rotated) {
    drawRegion(image, x, y, cutHeight, cutWidth, 2);
  } else {
    drawRegion(image, x, y, cutWidth, cutHeight);
  }
  return true;
}
