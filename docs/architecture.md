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
    ├── blender-elements/   # UI components that mimic the Blender GUI,
    ├── ui-protocol/        # Component based communication protocol for browser extensions
    └── excalibur-devtools/ # Excalibur panel built with ui-protocol
```

# pixi-devtools

The `__PIXI_INSPECTOR__` is constructed using the code in `pixi-panel/src/pixi-devtools/*`
These files can't use imports because they are eval'd in the context of the inspected page.

The connect.ts is continuously checking if a PIXI.Application or Phaser.Game is exposed a `__PIXI_APP__` or `__PHASER_APP__` respectively.
