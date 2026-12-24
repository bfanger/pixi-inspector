import type { NodeProperties, PixiDevtools } from "../types";
import pixiDevtools from "./pixiDevtools";
import pixiDevtoolsSelection from "./pixiDevtoolsSelection";
import pixiDevtoolsProperties from "./pixiDevtoolsProperties";
import pixiDevtoolsViewport from "./pixiDevtoolsViewport";
import pixiDevtoolsOverlay from "./pixiDevtoolsOverlay";
import pixiDevtoolsClickToSelect from "./pixiDevtoolsClickToSelect";
import refreshController from "ui-protocol/src/controllers/refreshController";
import type { UIProtocolInit } from "ui-protocol/src/svelte/defineUI";
import switchController from "ui-protocol/src/controllers/switchController";
import ifController from "ui-protocol/src/controllers/ifController";
import pixiApplicationTab from "./pixiApplicationTab";
import { evalListen } from "ui-protocol/src/evalBridge";
import rootController from "ui-protocol/src/controllers/rootController";
import { session } from "./storage";
import pixiTreeView from "./pixiTreeView";
import pixiToolbar from "./pixiToolbar";
import pixiMaterialTab from "./pixiMaterialTab";
import getVersion from "./getVersion";

const legacy = pixiDevtools() as PixiDevtools;
legacy.selection = pixiDevtoolsSelection();
const properties = pixiDevtoolsProperties(legacy);
legacy.properties = properties;
legacy.viewport = pixiDevtoolsViewport(legacy);
legacy.overlay = pixiDevtoolsOverlay(legacy);
pixiDevtoolsClickToSelect(legacy);

const win = window as any;
win.__UI_PROTOCOL__ = win.__UI_PROTOCOL__ ?? {};
evalListen(
  "pixi",
  rootController(() => [
    refreshController({
      interval: 2_000,
      children: [
        ifController(
          () => {
            if (legacy.renderer() ?? legacy.root()) {
              return false; // no patch needed
            }
            if (getUnpatchedExamples().length > 0) {
              return "examples";
            }
            if (win.PIXI?.[patched] || win.Phaser?.[patched]) {
              return false; // already patched
            }
            // show patch option when PIXI or Phaser is available
            return win.PIXI || win.Phaser ? "engine" : false;
          },
          initPatch,
          initLegacyUI,
        ),
      ],
    }),
  ]),
);

const patched = Symbol("patched");

export function initLegacyUI(): UIProtocolInit[] {
  let direction: "row" | "column" = "row";
  return [
    {
      component: "Region",
      props: { align: "end" },
      slots: {
        toolbar: [
          pixiToolbar(() => {
            return getVersion().engine === "pixi" && getVersion().major === 8;
          }),
        ],
        children: [
          {
            id: "panels",
            component: "SplitPanels",
            sync(patch) {
              patch.props.direction = direction;
            },
            events: {
              onresize: [
                (details) => {
                  const size = details as { width: number; height: number };
                  direction = size.width > 500 ? "row" : "column";
                },
                { throttle: 100 },
              ],
            },
            children: [
              {
                id: "sceneGraph",
                component: "SplitPanel",
                props: { minWidth: 200, minHeight: 80, size: 2 },
                children: initSceneGraph(),
              },
              {
                component: "SplitPanel",
                props: {
                  minWidth: 200,
                  minHeight: 100,
                  maxHeight: 680,
                  size: 3,
                },
                children: [
                  refreshController({
                    interval: 200,
                    children: [instructionsFallback(propertyTabs)],
                  }),
                ],
              },
            ],
          },
        ],
      },
    },
  ];
}

function initSceneGraph(): UIProtocolInit[] {
  const queryRef = { value: "" };
  let previous$pixi: any = win.$pixi;
  return [
    refreshController({
      interval: 1_000,
      sync(patch) {
        patch.props.interval = queryRef.value.length === 0 ? 1_000 : 5_000;
      },
      children: [
        {
          component: "Region",
          slots: {
            toolbar: [
              {
                component: "Box",
                props: { padding: 8 },
                children: [
                  {
                    component: "SearchInput",
                    props: { placeholder: "Search" },
                    getValue: () => queryRef.value,
                    events: {
                      setValue: [
                        (value) => {
                          queryRef.value = value;
                          return "sceneGraph";
                        },
                        { debounce: 300 },
                      ],
                      onclear() {
                        queryRef.value = "";
                        return "sceneGraph";
                      },
                    },
                  },
                  refreshController({
                    interval: 100,
                    sync() {
                      previous$pixi = win.$pixi;
                    },
                    refresh() {
                      return previous$pixi !== win.$pixi ? "panels" : undefined;
                    },
                  }),
                ],
              },
            ],
            children: [pixiTreeView(legacy, queryRef)],
          },
        },
      ],
    }),
  ];
}

function propertyTabs(): UIProtocolInit[] {
  const appRef: Parameters<typeof pixiApplicationTab>[0] = { value: undefined };
  const allTabs = {
    scene: { icon: "scene_data", label: "Scene Properties" },
    object: { icon: "object_data", label: "Object Properties" },
    text: { icon: "font_data", label: "Text Properties" },
    material: { icon: "material_data", label: "Material Properties" },
  } as const;
  type TabKey = keyof typeof allTabs;

  let previous$pixi: any = {};
  let previousTexture: unknown;
  let definitions: ReturnType<typeof properties.definitions>;
  let preferredTab: TabKey = "text";
  let availableTabs: TabKey[] = [];
  let activeTab: TabKey | undefined;

  function detect() {
    definitions = properties.definitions();
    availableTabs = [];
    const sceneVisible =
      appRef.value?.ticker || appRef.value?.renderer?.background?.color;
    if (sceneVisible) {
      availableTabs.push("scene");
    }
    if (definitions.object.length !== 0) {
      availableTabs.push("object");
    }
    if (definitions.text.length !== 0) {
      availableTabs.push("text");
    }
    if (win.$pixi?.texture) {
      availableTabs.push("material");
    }
    if (availableTabs.includes(preferredTab)) {
      activeTab = preferredTab;
    } else if (availableTabs.includes("object")) {
      activeTab = "object";
    } else {
      activeTab = availableTabs.at(-1);
    }
  }

  function enabledTabs() {
    return Object.fromEntries(
      Object.entries(allTabs).filter(([key]) =>
        availableTabs.includes(key as TabKey),
      ),
    );
  }
  const expanded = {
    ticker: true,
    renderer: true,
    transform: true,
    transformOrigin: true,
    skewDimensions: true,
    visibility: true,
    rendering: true,
    interactive: true,
    font: true,
    alignment: true,
    spacing: true,
    wordWrap: true,
    dropShadow: true,
    stroke: true,
  };

  type PropertyInit = Extract<
    UIProtocolInit,
    {
      component: "PixiObjectProperties" | "PixiTextProperties";
    }
  >;
  function initPanel(tab: "object" | "text"): Omit<PropertyInit, "component"> {
    return {
      props: { expanded },
      getValue: () => {
        const properties: NodeProperties = {};
        for (let i = 0; i < definitions[tab].length; i += 1) {
          const { key, get } = definitions[tab][i];
          properties[key] = get();
        }
        return properties;
      },
      setValue({ property, value }) {
        const definition = definitions[tab].find(
          (entry) => entry.key === property,
        );
        if (definition) {
          definition.set(value);
        }
      },
      events: {
        setExpanded(key, value) {
          expanded[key as keyof typeof expanded] = value;
        },
      },
    };
  }
  return [
    {
      component: "Tabs",
      events: {
        setActive(tab) {
          preferredTab = tab as TabKey;
          detect();
        },
      },
      sync(patch) {
        const nextApp = legacy.app();
        const nextTexture = win.$pixi?.texture;
        if (
          previous$pixi === win.$pixi &&
          appRef.value === nextApp &&
          !previousTexture === !nextTexture
        ) {
          return;
        }
        appRef.value = nextApp;
        previous$pixi = win.$pixi;
        previousTexture = nextTexture;
        detect();
        patch.props.tabs = enabledTabs();
        patch.props.active = activeTab;
      },
      children: [
        ifController(
          () => activeTab,
          (activeTabRef) => [
            switchController(() => activeTabRef.value, {
              scene: () => [pixiApplicationTab(appRef)],
              object: () => [
                {
                  component: "Box",
                  props: { padding: 8, gap: 1 },
                  children: [
                    {
                      component: "PixiObjectProperties",
                      ...initPanel("object"),
                    },
                  ],
                },
              ],
              text: () => [
                {
                  component: "Box",
                  props: { padding: 8, gap: 1 },
                  children: [
                    {
                      component: "PixiTextProperties",
                      ...initPanel("text"),
                    },
                  ],
                },
              ],
              material: () => [pixiMaterialTab()],
            }),
          ],
        ),
      ],
    },
  ];
}

const patches = {
  engine: {
    fn: patchRenderEngine,
    message:
      "Patching the render engine is available. This type of Devtools connection is less reliable",
  },
  examples: {
    fn: patchPixiExamples,
    message: "iframe sandbox is blocking the extension",
  },
};

function initPatch(ref: { value: keyof typeof patches }): UIProtocolInit[] {
  if (session.get(`pixi:patch:${ref.value}`)) {
    return [
      refreshController({
        interval: 250,
        syncTarget: "root", // re-evaluate if the patch is still needed
        sync() {
          patches[ref.value].fn();
        },
      }),
      {
        component: "Warning",
        props: { message: "Attempting to patch..." },
      },
    ];
  }
  return [
    {
      component: "Warning",
      props: { message: patches[ref.value].message },
    },
    {
      component: "Box",
      props: { padding: 8 },
      children: [
        {
          component: "Button",
          props: { label: "Apply patch" },
          events: {
            onclick() {
              patches[ref.value].fn();
              session.set(`pixi:patch:${ref.value}`, true);
              return "root";
            },
          },
        },
      ],
    },
    {
      component: "PixiInstructions",
      events: {
        copy(text) {
          win.copy(text);
        },
      },
    },
  ];
}

function patchRenderEngine() {
  if (win.PIXI) {
    patchPixi(win.PIXI);
  } else if (win.Phaser) {
    patchPhaser(win.Phaser);
  } else {
    console.error("Patching failed");
  }
}

/**
 * Expose the game as __PHASER_GAME__ when it updates its scenes.
 * Game.step is bound when the loop starts, but it calls this.scene.update()
 * every frame, so patching SceneManager also captures games that are already running.
 */
function patchPhaser(Phaser: any) {
  if (Phaser[patched]) {
    return;
  }
  const proto = Phaser.Scenes?.SceneManager?.prototype;
  const update = proto?.update;
  if (typeof update !== "function") {
    console.error("Patching failed: SceneManager.update is not a function");
    return;
  }
  Phaser[patched] = true;
  proto.update = function pixiDevtoolsSceneUpdate(...args: any[]) {
    win.__PHASER_GAME__ ??= this.game;
    return update.apply(this, args) as unknown;
  };
}

function patchPixi(PIXI: any) {
  if (PIXI[patched]) {
    return;
  }
  PIXI[patched] = true;
  for (const prop of ["Renderer", "WebGLRenderer"]) {
    const Renderer = PIXI[prop];
    if (Renderer) {
      const { render } = Renderer.prototype;
      Renderer.prototype.render = function pixiDevtoolsRender(...args: any[]) {
        win.__PATCHED_RENDERER__ = this;
        win.__PATCHED_RENDERER_STAGE__ = args[0];
        return render.call(this, ...args) as unknown;
      };
    }
  }
}

function instructionsFallback(normal: () => UIProtocolInit[]) {
  let timer: number | undefined;
  let instructions = false;

  return ifController(
    () => {
      if (legacy.root()) {
        instructions = false;
        clearTimeout(timer);
        timer = undefined;
        return false;
      }
      if (!timer) {
        timer = window.setTimeout(() => {
          instructions = true;
        }, 2_000);
      }
      return instructions;
    },
    () => [
      {
        component: "PixiInstructions",
        events: {
          copy(text) {
            win.copy(text);
          },
        },
      },
    ],
    normal,
  );
}

function getUnpatchedExamples() {
  if (location.origin !== "https://pixijs.com") {
    return [];
  }
  return document.querySelectorAll<HTMLIFrameElement>(
    'iframe.px-ed-frame[sandbox]:not([data-pixi-devtools="patched"])',
  );
}

let iframesObserver: MutationObserver | undefined;

/**
 * Patch the iframe's on https://pixijs.com to allow the devtools to connect to the examples and tutorials
 */
function patchPixiExamples() {
  if (!iframesObserver) {
    iframesObserver = new MutationObserver((mutations) => {
      if (
        mutations.some((mutation) =>
          Array.from(mutation.addedNodes).some(
            (node) =>
              node instanceof HTMLIFrameElement ||
              (node instanceof Element && node.querySelector("iframe")),
          ),
        )
      ) {
        patchPixiExamples();
      }
    });
    iframesObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }
  const descriptor = Object.getOwnPropertyDescriptor(
    HTMLIFrameElement.prototype,
    "srcdoc",
  )!;
  for (const iframe of getUnpatchedExamples()) {
    iframe.dataset.pixiDevtools = "patched";
    iframe.sandbox.add("allow-same-origin");
    let current = descriptor.get!.call(iframe) as string;
    Object.defineProperty(iframe, "srcdoc", {
      configurable: true,
      enumerable: true,
      get(): string {
        return current;
      },
      set(this: HTMLIFrameElement, html: string) {
        if (
          !html.includes("__PIXI_APP__") &&
          /const%20app%20%3D%20new%20(PIXI\.)?Application\(/.test(html)
        ) {
          html = html.replace(
            "document.body.appendChild(app.",
            "globalThis.__PIXI_APP__%20%3D%20app%3Bdocument.body.appendChild(app.",
          );
        }
        current = html;
        if (this.src.startsWith("blob:")) {
          URL.revokeObjectURL(this.src);
        }
        this.removeAttribute("srcdoc");
        this.src = html
          ? URL.createObjectURL(new Blob([html], { type: "text/html" }))
          : "about:blank";
      },
    });
    if (current) {
      iframe.srcdoc = current;
    }
  }
}
