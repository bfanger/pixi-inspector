import type { GameObjects } from "phaser";
import type { UniversalNode } from "../types";

type Region = {
  image: CanvasImageSource;
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: number;
};

type PixiTexture = {
  frame: { x: number; y: number; width: number; height: number };
  rotate?: number;
  source?: { resource?: CanvasImageSource; resolution: number };
  baseTexture?: {
    resource?: { source?: CanvasImageSource }; // Pixi 5, 6 & 7
    source?: CanvasImageSource; // Pixi 2, 3 & 4
    resolution: number;
  };
};

/**
 * Draw the sprite a scaled down canvas.
 */
export default function drawPreview(
  node: UniversalNode,
): OffscreenCanvas | undefined {
  const region = getRegion(node);
  if (!region) {
    return undefined;
  }
  const size = 64;
  const { image, x, y, width, height, rotate } = region;
  const scale = Math.min(1, size / Math.max(width, height));

  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  const [w, h] = rotate % 4 === 2 ? [height, width] : [width, height];
  ctx.translate((w * scale) / 2, (h * scale) / 2);
  ctx.rotate((-rotate * Math.PI) / 4);
  ctx.scale(scale, scale);
  try {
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
  } catch {
    return undefined;
  }
  return canvas;
}

function getRegion(node: UniversalNode): Region | undefined {
  if ("frame" in node && node.frame) {
    return getPhaserRegion(node.frame);
  }
  if ("texture" in node && node.texture) {
    return getPixiRegion(node.texture as unknown as PixiTexture);
  }
}

function getPhaserRegion(
  frame: GameObjects.Sprite["frame"],
): Region | undefined {
  const image = frame.source?.image as CanvasImageSource | null | undefined;
  if (!image) {
    return undefined;
  }
  const { cutX: x, cutY: y, cutWidth, cutHeight, rotated } = frame;
  return rotated
    ? { image, x, y, width: cutHeight, height: cutWidth, rotate: 2 }
    : { image, x, y, width: cutWidth, height: cutHeight, rotate: 0 };
}

function getPixiRegion(texture: PixiTexture): Region | undefined {
  const { source, frame, rotate = 0 } = texture;
  const baseTexture = "source" in texture ? undefined : texture.baseTexture;
  const image =
    source?.resource ?? baseTexture?.resource?.source ?? baseTexture?.source;
  if (!image || !frame) {
    return undefined;
  }
  const resolution = (source ?? baseTexture)?.resolution ?? 1;
  return {
    image,
    x: frame.x * resolution,
    y: frame.y * resolution,
    width: frame.width * resolution,
    height: frame.height * resolution,
    rotate,
  };
}
