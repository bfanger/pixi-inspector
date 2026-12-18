/**
 * https://pixijs.com/examples/basic/container
 * (PixiJS v5)
 */
import {
  Application,
  Container,
  Sprite,
  Texture,
  settings,
} from "pixi.js-v5/lib/pixi.es.js";

// v5 refuses WebGL on software/blocklisted GPUs (VMs, WSL); v6+ defaults to false.
settings.FAIL_IF_MAJOR_PERFORMANCE_CAVEAT = false;

const app = new Application({
  backgroundColor: 0xa8e6b8,
  width: 640,
  height: 480,
  resolution: window.devicePixelRatio || 1,
});

const { view: canvas } = app;
canvas.style.width = "640px";
canvas.style.maxWidth = "100%";
const devTools = document.querySelector("dev-tools");
if (!devTools) {
  document.body.appendChild(canvas);
} else {
  document.body.insertBefore(canvas, devTools);
}

const container = new Container();

app.stage.addChild(container);

const texture = await Texture.fromURL("https://pixijs.com/assets/bunny.png");

for (let i = 0; i < 25; i += 1) {
  const bunny = new Sprite(texture);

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
