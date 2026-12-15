import { existsSync } from "node:fs";
import type { StorybookConfig } from "@storybook/svelte-vite";

const config: StorybookConfig = {
  framework: "@storybook/svelte-vite",
  stories: ["../src/**/*.stories.@(ts|svelte)"],
  addons: ["@storybook/addon-vitest"],
  core: {
    allowedHosts: ["pixi-inspector.localhost"],
  },
  viteFinal(config) {
    if (existsSync("/.dockerenv")) {
      config.server = {
        ...config.server,
        watch: { usePolling: true, interval: 1000 },
      };
    }
    return config;
  },
};

export default config;
