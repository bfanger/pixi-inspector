This is a mono repo containing Svelte & Typescript projects & packages used for building a Browser extension to debug game engines like Pixi.js

## File Structure

```
├── browser-extensions/     # Browser extensions
│   ├── chrome-extension/   # Chrome browser extension
│   └── firefox-extension/  # Firefox browser extension
│
├── demo-apps/              # Multiple example projects with debugging objects exposed
│
├── packages/               # Shared packages
│   ├── blender-elements/   # Blender-inspired UI components
│   ├── pixi-panel/         # The pixi.js dev browser extension
│   └── ui-protocol/        # UI protocol definitions
│
├── docs/                   # Documentation
```

## Browser support

The extension only runs in the latest desktop Chrome and Firefox, so use modern APIs directly. Skip fallbacks for features that are supported in both.

## Formatting

In UI inits (`defineUI({...})`, `refreshController({...})`, etc.) place `id` as first property and `children` as the last property when they are specified.

When writing or editing code try to follow Prettier formatting rules using the default prettier settings.

## Linting

Before running lint run `npm run format` in the mono-repo root and fix these issues first.

The projects and packages are linted by the `npm run lint` command in the mono-repo root (typically the pixi-inspector folder)

## Rules

- Do NOT use the read tool for packages/blender-elements/src/icons.json
  To list the available icons use `jq keys`
