# Overview

```
├── browser-extensions/     # Browser extensions
│   ├── chrome-extension/   # Chrome specific code
│   └── firefox-extension/  # Firefox specific code
│
├── demo-apps/              # Example projects for each supported game engine,
│                           # each exposing its app/game instance for debugging
│
└── packages/
    ├── pixi-panel/         # The "Pixi DevTools" browser panel
    ├── blender-elements/   # UI components that mimic the Blender GUI
    ├── ui-protocol/        # Component-based communication protocol for browser extensions
    └── excalibur-devtools/ # Excalibur panel built with ui-protocol
```

# pixi-devtools

The code in `pixi-panel/src/pixi-devtools/*` runs in the context of the inspected page.
The entrypoints are bundled by esbuild into `pixi-panel/build/*.txt` (`npm run dev` / `prebuild`), and the panel injects that text into the page via `inspectedWindow.eval`.

- `ui-connect/ui-connect.ts` (receiver `"connect"`): polls the page (every 100ms, after ~10s every 5s) for something to inspect, such as `__PIXI_APP__`, `__PIXI_STAGE__`, `__PIXI_RENDERER__`, `__PHASER_GAME__` or a `PIXI` global that can be patched. When it finds one, it fires a `Trigger` that tells the panel to connect to that frame. Every iframe is also checked, and when multiple frames are detected a select menu appears to switch between them.
- `pixi-devtools/ui-legacy.ts` (receiver `"pixi"`): builds the devtools (`pixiDevtools.ts` plus the outline, selection, properties, viewport, overlay and click-to-select modules) and the UI-protocol tree for the panel: toolbar, scene tree, and the application and material tabs.

# UI Protocol

Instead of sending data to the devtools panel, the page sends the UI in a serializable format, a vdom-ish approach (`packages/ui-protocol`).

This decouples the data from how it is presented, and prevents serializing data that is not visible.
All state lives on the page; the panel doesn't have state.

Because the protocol isn't tied to a specific engine, it can also be used for other engines, for example `packages/excalibur-devtools`.

# Gizmos (edit mode)

Gizmos are interactive controls placed on top of the canvas.

The gizmos are custom elements (`blender-elements/src/gizmos`): `gizmo-move`, `gizmo-rotate`, etc.

Gizmos and other editor elements run in the context of the page and have direct read and write access to the objects.
