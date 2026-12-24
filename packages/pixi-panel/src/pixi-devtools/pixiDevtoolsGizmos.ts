import { persistent } from "./storage";
import { getScreenLocation, setScreenLocation } from "../pixi-gizmo-fns";
import type GizmoToolbarElement from "blender-elements/src/gizmos/gizmo-toolbar";
import type GizmoMoveElement from "blender-elements/src/gizmos/gizmo-move";
import type { GizmoMoveEvent } from "blender-elements/src/gizmos/gizmo-move";
import type GizmoRotateElement from "blender-elements/src/gizmos/gizmo-rotate";
import type { GizmoRotateEvent } from "blender-elements/src/gizmos/gizmo-rotate";
import type GizmoScaleElement from "blender-elements/src/gizmos/gizmo-scale";
import type { GizmoScaleEvent } from "blender-elements/src/gizmos/gizmo-scale";
import type { Sprite } from "pixi.js";
import type { UniversalNode } from "../types";
import { isContainer3D } from "../pixi-fns";

const localAngle = false;

export default function pixiDevtoolsGizmos(
  gizmos: HTMLElement,
  getSprite: () => Sprite,
) {
  const gizmoToolbar = document.createElement(
    "gizmo-toolbar",
  ) as GizmoToolbarElement;
  gizmoToolbar.style.pointerEvents = "auto";
  gizmoToolbar.value =
    persistent.get<GizmoToolbarElement["value"]>("gizmo:active") ?? "translate";
  gizmos.appendChild(gizmoToolbar);

  const gizmoRotate = document.createElement(
    "gizmo-rotate",
  ) as GizmoRotateElement;
  gizmoRotate.style.pointerEvents = "auto";
  gizmoRotate.hidden = true;
  gizmos.appendChild(gizmoRotate);

  const gizmoMove = document.createElement("gizmo-move") as GizmoMoveElement;
  gizmoMove.style.pointerEvents = "auto";
  gizmoMove.hidden = true;
  gizmos.appendChild(gizmoMove);

  const gizmoScale = document.createElement("gizmo-scale") as GizmoScaleElement;
  gizmoScale.style.pointerEvents = "auto";
  gizmoScale.hidden = true;
  gizmos.appendChild(gizmoScale);

  /** Show gizmo's based on the toolbar setting */
  function restoreVisibility() {
    const active = gizmoToolbar.value;
    const combined = active === "transform";
    gizmoMove.combined = combined;
    gizmoRotate.combined = combined;
    gizmoScale.combined = combined;
    gizmoMove.hidden = !combined && active !== "translate";
    gizmoRotate.hidden = !combined && active !== "rotate";
    gizmoScale.hidden = !combined && active !== "scale";
  }
  restoreVisibility();

  // Toolbar events
  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (e.key === "t" && tag !== "INPUT" && tag !== "TEXTAREA") {
      gizmoToolbar.hidden = !gizmoToolbar.hidden; // Toggle toolbar when pressing "t"
    }
  });
  gizmoToolbar.addEventListener("change", () => {
    restoreVisibility();
    persistent.set("gizmo:active", gizmoToolbar.value);
  });

  // Move events
  gizmoMove.addEventListener("move-start", () => {
    gizmoRotate.hidden = true;
    gizmoScale.hidden = true;
    gizmos.classList.add("dragging");
  });
  gizmoMove.addEventListener("move-end", (e) => {
    const { detail } = e as GizmoMoveEvent;
    const sprite = getSprite();
    setScreenLocation(sprite, { x: detail.x, y: detail.y });
    gizmos.classList.remove("dragging");
    restoreVisibility();
  });
  gizmoMove.addEventListener("move-value", (e) => {
    const { detail } = e as GizmoMoveEvent;
    const sprite = getSprite();
    setScreenLocation(sprite, { x: detail.x, y: detail.y });
  });

  // Scale events
  let scaleStart: { x: number; y: number } | undefined;
  gizmoScale.addEventListener("scale-start", () => {
    gizmoMove.hidden = true;
    gizmoRotate.hidden = true;
    const sprite = getSprite();
    scaleStart = { x: sprite.scale.x, y: sprite.scale.y };
  });
  gizmoScale.addEventListener("scale-value", (e) => {
    const { detail } = e as GizmoScaleEvent;
    const sprite = getSprite();
    if (!scaleStart) {
      return;
    }
    sprite.scale.x = scaleStart.x * detail.scaleX;
    sprite.scale.y = scaleStart.y * detail.scaleY;
  });
  gizmoScale.addEventListener("scale-end", (e) => {
    const { detail } = e as GizmoScaleEvent;
    const sprite = getSprite();
    if (scaleStart) {
      sprite.scale.x = scaleStart.x * detail.scaleX;
      sprite.scale.y = scaleStart.y * detail.scaleY;
      scaleStart = undefined;
    }
    restoreVisibility();
  });

  // Rotate events
  let rotateStart: number | undefined;
  gizmoRotate.addEventListener("rotate-start", () => {
    rotateStart = getSprite()?.rotation ?? 0;
    gizmoMove.hidden = true;
    gizmoScale.hidden = true;
  });
  gizmoRotate.addEventListener("rotate-value", (e: Event) => {
    const sprite = getSprite();
    if (rotateStart !== undefined) {
      sprite.rotation =
        rotateStart + ((e as GizmoRotateEvent).detail * Math.PI) / 180;
    }
  });
  gizmoRotate.addEventListener("rotate-end", (e: Event) => {
    const sprite = getSprite();
    if (rotateStart !== undefined) {
      sprite.rotation =
        rotateStart + ((e as GizmoRotateEvent).detail * Math.PI) / 180;
    }
    rotateStart = undefined;
    restoreVisibility();
  });

  /** Synchronize the position of gizmo's to the position of the active sprite */
  return function updateGizmos(node: UniversalNode | undefined) {
    if (!isSprite(node) || persistent.get("gizmo:hidden")) {
      gizmos.hidden = true;
    } else {
      gizmos.hidden = false;
      const position = getScreenLocation(node);
      gizmoRotate.x = position.x;
      gizmoRotate.y = position.y;
      gizmoMove.x = position.x;
      gizmoMove.y = position.y;
      gizmoScale.x = position.x;
      gizmoScale.y = position.y;
      if (localAngle && node.parent) {
        const m = node.parent.worldTransform;
        gizmoMove.setAngle(Math.atan2(m.b, m.a));
      }
    }
  };
}

function isSprite(sprite: UniversalNode | undefined): sprite is Sprite {
  if (!sprite || isContainer3D(sprite) || !("parent" in sprite)) {
    return false;
  }
  if (typeof sprite?.position?.x !== "number") {
    return false;
  }
  return true;
}
