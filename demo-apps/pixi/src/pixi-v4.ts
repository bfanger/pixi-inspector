/**
 * https://pixijs.com/examples/basic/container
 * (PixiJS v4)
 */
import * as PIXI from "pixi.js-v4/dist/pixi.js";

const app = new PIXI.Application({
  backgroundColor: 0xf0e2a0,
  width: 640,
  height: 480,
  resolution: window.devicePixelRatio || 1,
});

const canvas: HTMLCanvasElement = app.view;
canvas.style.width = "640px";
canvas.style.maxWidth = "100%";
const devTools = document.querySelector("dev-tools");
if (!devTools) {
  document.body.appendChild(canvas);
} else {
  document.body.insertBefore(canvas, devTools);
}

const container = new PIXI.Container();

app.stage.addChild(container);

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

container.x = app.screen.width / 2;
container.y = app.screen.height / 2;

container.pivot.x = container.width / 2;
container.pivot.y = container.height / 2;

// Add ?spin=0 to the url to disable the spinning container
if (new URLSearchParams(window.location.search).get("spin") !== "0") {
  app.ticker.add((delta: number) => {
    container.rotation -= 0.01 * delta;
  });
}

const exposeApp = true as boolean;
if (exposeApp) {
  (globalThis as any).__PIXI_APP__ = app;
} else {
  (globalThis as any).__PIXI_STAGE__ = app.stage;
  (globalThis as any).__PIXI_RENDERER__ = app.renderer;
}
(globalThis as any).$pixi = container.children[12];

(globalThis as any).destroyBunny = () => {
  container.children[12]?.destroy();
};

await import("./ui");
