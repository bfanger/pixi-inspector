/**
 * https://pixijs.com/examples/basic/container
 * (PixiJS v2, which has no Application, Container or Ticker classes)
 */
import PIXI from "pixi.js-v2";

const width = 640;
const height = 480;
const stage = new PIXI.Stage(0xc8c8c8);
const renderer = PIXI.autoDetectRenderer(width, height, {
  resolution: window.devicePixelRatio || 1,
});

const canvas: HTMLCanvasElement = renderer.view;
canvas.style.width = "640px";
canvas.style.maxWidth = "100%";
const devTools = document.querySelector("dev-tools");
if (!devTools) {
  document.body.appendChild(canvas);
} else {
  document.body.insertBefore(canvas, devTools);
}

const container = new PIXI.DisplayObjectContainer();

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
let lastTime = performance.now();
function tick(time: number) {
  if (spin) {
    const delta = (time - lastTime) / (1000 / 60);
    container.rotation -= 0.01 * delta;
  }
  lastTime = time;
  renderer.render(stage);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

(globalThis as any).__PIXI_STAGE__ = stage;
(globalThis as any).__PIXI_RENDERER__ = renderer;
(globalThis as any).$pixi = container.children[12];

// v2 display objects have no destroy() method
(globalThis as any).destroyBunny = () => {
  const bunny = container.children[12];
  if (bunny) {
    container.removeChild(bunny);
  }
};

await import("./ui");
