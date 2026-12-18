# Version 3

## Vision

- Feel like a visual editor, with things like move and scale gizmos.
- There have been requests to make the input fields respond to arrow keys, but what if you could click on a sprite and move it in both dimensions with the arrow keys.
  "Where we're going, we don't need ~~roads~~ _input fields_ - Dr. Emmett Brown"

## Learnings from v2

Building a multi-engine, multi-version devtools is a hard problem.

### The one type to represent them all

Pixi.js v8 has a cleaner but different API compared to previous versions of Pixi.js, and Phaser.js also has a different API.
In v2 we created an abstraction, but this created a [big weak type](https://en.wikipedia.org/wiki/God_object): NodeProperties.
This is a type that contains a lot of properties and almost all of them are optional.
Creating a UI that switches based on available fields is troublesome; it also creates mapping problems as all underlying data models must map to this abstraction.

### Frontend Framework

React, Vue and Svelte are all built with the use-case: "Render the UI and update based on intermittent/small state changes" in mind.
But games can change anything in the scene 60 times per second. This, in combination with no direct access/communication, forces a trade-off between showing the current value and performance impact.

### Moving from v1 to v2

Chrome extensions becoming stricter, combined with a rewrite, resulted in shipping a version that was missing features.
This frustrated users.

### The DX of making Chrome extensions

Writing and debugging a devtool panel inside a devtool panel works, but isn't a nice experience.

## Technical design

### Dual mode

Embedding v2 into v3 will allow users to keep using the extension as-is in "legacy mode" and switch to the new mode when the new version is an improvement for them.

The new mode of v3 will focus on bringing the best experience for the latest version of Pixi.js.
But it should also make porting these features possible without relying on too many if statements.

## Adapters

Adapters run in the same context as the engine.
An adapter is purpose-built and deeply connected to a specific version of an engine.
The Pixi_v8 adapter will use shared utility functions; this allows reusing code for when the underlying structure is the same between versions.
