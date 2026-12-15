//@ts-check
import { existsSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    {
      name: "tiled-tileset-plugin",
      resolveId: {
        order: "pre",
        handler(sourceId) {
          if (!sourceId.endsWith(".tsx")) {
            return;
          }
          return { id: `tileset:${sourceId}`, external: "relative" };
        },
      },
    },
  ],
  build: { assetsInlineLimit: 0, sourcemap: true },
  server: existsSync("/.dockerenv")
    ? { host: true, watch: { usePolling: true, interval: 1000 } }
    : undefined,
});
