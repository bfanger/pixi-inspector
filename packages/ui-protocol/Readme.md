# UI Protocol

A Chrome DevTools panel has no direct access to the actual JavaScript objects on the inspected page and it's also very difficult to send information from the page to the DevTools panel, but the DevTools panel can ask for information.

UI Protocol takes inspiration from HTML, but HTML serializes UI to a string and UI Protocol uses JSON as the format and only receives a UI patch.

## Departure from MVC

To show information from the inspected page we need to serialize that information. In the past we standardized the format of the data "model" so a Sprite from Phaser and Pixi looked the same. It became increasingly difficult to normalize the data as the extension tries to support all Pixi.js & Phaser versions.

UI Protocol flips the concept: the UI is described in a standardized format and is constructed and managed on the inspected page.
So which inputs are shown where and with which label are defined and controlled on the inspected page.

This ensures only data that is visible in the UI is sent to the DevTools panel.

## Considerations

Writing the UI in an XML-like format like JSX would be nice and feel familiar, but this would create a lot of overhead.

```jsx
const ui = (
  <panel>
    <vector-input
      labels={["Position X", "Y", "Z"]}
      values={[sprite.position.x, sprite.position.y, sprite.position.z]}
      onchange="setPosition(event)"
    />
  </panel>
);
```

Games update at 60 FPS and we don't want to create a new UI tree very often.

Therefore the UI Protocol mutates the tree in-place based on small patches.

UI Protocol uses message definitions that allow creating and updating the UI in a serialized format.
The code running with direct access to the game controls the UI but doesn't render it.

## Synchronization

The inspected page maintains a virtual component tree of Controller nodes; that tree is a snapshot of the tree, it is the state of the component tree in the DevTools panel.
Nodes of that tree are connected to actual game objects, but updates to the tree are not initiated by the game objects.
The tree is not the actual UI and also doesn't contain the actual data.

The DevTools panel also maintains a virtual component tree, but with Display nodes. That tree is also a snapshot of the tree, but its nodes are not connected to game objects; they are connected to UI components.

The DevTools panel initiates the synchronization, but the first step of the synchronization takes place in the inspected page.
DevTools can send events and updated data (onchange).

The inspected page walks the tree and for each node determines if the tree needs to change, or if values in the node are updated.
This `syncTree()` creates a patch in the UI protocol format and updates the virtual tree in the inspected page.

The patch that was created is received by the DevTools panel and is applied to the virtual tree in the DevTools panel `applyPatch()`.
During this process the actual UI is also created and updated.

### Sync targets

An event syncs the node it was fired on and everything inside it.
To sync a larger part of the tree, return the `id` of a parent from the event handler. The root node has the id `"root"`.

```ts
defineUI({
  id: "stats",
  component: "Box",
  children: [
    {
      component: "Button",
      events: { onclick: () => "stats" }, // sync the Box
    },
    refreshController({
      interval: 1000, // sync the children every second
      children: [
        // ...
      ],
    }),
  ],
});
```

## A Remote UI patch

```json
{
  "values": [
    {
      "path": [
        { "slot": "children", "index": 0 },
        { "slot": "children", "index": 1 }
      ],
      "value": 123
    }
  ],
  "replacements": [],
  "appends": [
    {
      "path": [
        { "slot": "children", "index": 0 },
        { "slot": "children", "index": 2 }
      ],
      "component": "NumberInput",
      "props": { "label": "Speed" },
      "value": 1
    }
  ],
  "truncates": [{ "path": [{ "slot": "children", "index": 1 }], "length": 1 }]
}
```

Props are applied first, then data, then replacements, after that the appends and finally the truncations.
