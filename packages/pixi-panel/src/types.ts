import type { Container3D } from "@pixi/3d";
import type { GameObjects, Scene, Scenes } from "phaser";
import type {
  Container,
  Cursor,
  EventMode,
  TextStyleAlign,
  TextStyleFontStyle,
  TextStyleFontVariant,
  TextStyleFontWeight,
  TextStyleLineJoin,
  TextStyleTextBaseline,
  TextStyleWhiteSpace,
} from "pixi.js";
import type pixiDevtools from "./pixi-devtools/pixiDevtools";
import type pixiDevtoolsOverlay from "./pixi-devtools/pixiDevtoolsOverlay";
import type pixiDevtoolsProperties from "./pixi-devtools/pixiDevtoolsProperties";
import type pixiDevtoolsSelection from "./pixi-devtools/pixiDevtoolsSelection";
import type pixiDevtoolsViewport from "./pixi-devtools/pixiDevtoolsViewport";

export type PixiDevtools = ReturnType<typeof pixiDevtools> & {
  selection: ReturnType<typeof pixiDevtoolsSelection>;
  viewport: ReturnType<typeof pixiDevtoolsViewport>;
  overlay: ReturnType<typeof pixiDevtoolsOverlay>;
  properties: ReturnType<typeof pixiDevtoolsProperties>;
};

/** A node in an PixiJS stage, PixiJS 3D scene or Phaser scene */
export type UniversalNode =
  | Container
  | Container3D
  | Scene
  | GameObjects.GameObject
  | Scenes.SceneManager
  | GameObjects.Container
  | GameObjects.Particles.ParticleEmitter;

export type PropertyTab = "object" | "text";
export type PropertyTabState = {
  tabs: PropertyTab[];
  active: PropertyTab;
  properties?: NodeProperties;
};

export type NodeProperties = {
  // Object
  x?: number;
  y?: number;
  z?: number;
  angle?: number;
  angleX?: number;
  angleY?: number;
  angleZ?: number;
  scaleX?: number;
  scaleY?: number;
  scaleZ?: number;
  anchorX?: number;
  anchorY?: number;
  pivotX?: number;
  pivotY?: number;
  originX?: number;
  originY?: number;
  skewX?: number;
  skewY?: number;
  width?: number;
  height?: number;
  depth?: number;
  alpha?: number;
  visible?: boolean;
  cullable?: boolean;
  sortableChildren?: boolean;
  zIndex?: number;
  interactive?: boolean;
  cursor?: Cursor;
  buttonMode?: boolean;
  interactiveChildren?: boolean;
  eventMode?: EventMode;
  // Text
  text?: string;
  align?: TextStyleAlign;
  breakWords?: boolean;
  dropShadow?: boolean;
  dropShadowAlpha?: number;
  dropShadowAngle?: number;
  dropShadowBlur?: number;
  dropShadowColor?: string;
  dropShadowDistance?: number;
  fontFamily?: string;
  fontSize?: number;
  fontStyle?: TextStyleFontStyle;
  fontVariant?: TextStyleFontVariant;
  fontWeight?: TextStyleFontWeight;
  leading?: number;
  letterSpacing?: number;
  lineHeight?: number;
  lineJoin?: TextStyleLineJoin;
  miterLimit?: number;
  padding?: number;
  stroke?: string;
  strokeThickness?: number;
  textBaseline?: TextStyleTextBaseline;
  trim?: boolean;
  whiteSpace?: TextStyleWhiteSpace;
  wordWrap?: boolean;
  wordWrapWidth?: number;
};
