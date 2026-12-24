/**
 * Based on the 3D demo of https://github.com/EneaEntertainment/pixi-scene-inspector (MIT, see ./LICENSE)
 */
import { Application, Cache } from "pixi.js";
import { buildThreeDDemoScene } from "./scene";

async function main() {
  const gameRoot = document.getElementById("game");

  if (!gameRoot) {
    throw new Error("#game root missing");
  }

  const app = new Application();

  await app.init({
    resizeTo: gameRoot,
    background: "#1a1a2e",
    antialias: true,
    preference: "webgl",
    useBackBuffer: true,
    resolution: Math.min(window.devicePixelRatio, 2),
    autoDensity: true,
  });

  gameRoot.appendChild(app.canvas);

  const globals = globalThis as typeof globalThis & {
    __PIXI_APP__?: Application;
    __PIXI_CACHE__?: typeof Cache;
  };

  globals.__PIXI_APP__ = app;
  globals.__PIXI_CACHE__ = Cache;

  app.stage.label = "stage";

  await buildThreeDDemoScene(app);
}

void main();
