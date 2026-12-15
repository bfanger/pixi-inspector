import type { Meta, StoryObj } from "@storybook/svelte-vite";
import ExampleComponent from "./Example.svelte";

const meta: Meta<typeof ExampleComponent> = {
  title: "Display / ImageViewer",
  component: ExampleComponent,
};
export default meta;

export const Example: StoryObj = {};
