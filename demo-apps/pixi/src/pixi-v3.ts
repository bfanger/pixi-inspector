/**
 * https://pixijs.com/examples/basic/container
 * (PixiJS v3, which has no Application class)
 */
import PIXI from "pixi.js-v3/bin/pixi.js";

const width = 640;
const height = 480;
const renderer = PIXI.autoDetectRenderer(width, height, {
  backgroundColor: 0xa0c8f0,
  resolution: window.devicePixelRatio || 1,
});
const stage = new PIXI.Container();

const canvas: HTMLCanvasElement = renderer.view;
canvas.style.width = "640px";
canvas.style.maxWidth = "100%";
const devTools = document.querySelector("dev-tools");
if (!devTools) {
  document.body.appendChild(canvas);
} else {
  document.body.insertBefore(canvas, devTools);
}

const container = new PIXI.Container();

stage.addChild(container);

const image = new Image();
image.crossOrigin = "anonymous";
image.src = "https://pixijs.com/assets/bunny.png";
await image.decode();
const texture = new PIXI.Texture(new PIXI.BaseTexture(image));

for (let i = 0; i < 25; i += 1) {
  const bunny = new PIXI.Sprite(texture);

  bunny.x = (i % 5) * 40;
  bunny.y = Math.floor(i / 5) * 40;
  container.addChild(bunny);
}
container.children[12].name = "bunny";

container.x = width / 2;
container.y = height / 2;

container.pivot.x = container.width / 2;
container.pivot.y = container.height / 2;

// Add ?spin=0 to the url to disable the spinning container
const spin = new URLSearchParams(window.location.search).get("spin") !== "0";
PIXI.ticker.shared.add((delta: number) => {
  if (spin) {
    container.rotation -= 0.01 * delta;
  }
  renderer.render(stage);
});

(globalThis as any).__PIXI_STAGE__ = stage;
(globalThis as any).__PIXI_RENDERER__ = renderer;
(globalThis as any).$pixi = container.children[12];

(globalThis as any).destroyBunny = () => {
  container.children[12]?.destroy();
};

await import("./ui");
