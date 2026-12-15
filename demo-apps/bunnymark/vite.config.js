// @ts-check
import { existsSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  define: {
    global: "window",
  },
  server: existsSync("/.dockerenv")
    ? { host: true, watch: { usePolling: true, interval: 1000 } }
    : undefined,
});
