import components from "ui-protocol/src/svelte/components";
import Instructions from "./Instructions.svelte";
import ObjectProperties from "./ObjectProperties.svelte";
import TextProperties from "./TextProperties.svelte";

// Register Pixi components for ui-protocol
Object.assign(components, {
  PixiInstructions: Instructions,
  PixiObjectProperties: ObjectProperties,
  PixiTextProperties: TextProperties,
});

declare global {
  interface UIProtocolComponents {
    PixiInstructions: typeof Instructions;
    PixiObjectProperties: typeof ObjectProperties;
    PixiTextProperties: typeof TextProperties;
  }
}
