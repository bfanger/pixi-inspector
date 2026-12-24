import type { Container3D, View3D } from "@pixi/3d";

/**
 * Detect nodes inside the 3D scene of a `View3D`.
 * Based on the shape, as the classes from the inspected page are not available.
 */
export function isContainer3D(node: unknown): node is Container3D {
  return typeof node === "object" && node !== null && "view3d" in node;
}

/**
 * Detect the 2D container that renders a 3D scene.
 */
export function isView3D(node: object): node is View3D {
  return "root" in node && isContainer3D(node.root);
}

const RAD_TO_DEG = 180 / Math.PI;

type Angles = { x: number; y: number; z: number };

/**
 * Get the rotation of a 3D node in degrees.
 *
 * `node.angle` is outdated when the rotation was set via the quaternion (`lookAt()`, models & animations),
 * in that case the angles are calculated from the quaternion.
 */
export function getAngles3D(node: Container3D): Angles {
  const { x, y, z } = node.angle;
  if (node.rotationDirty || matchesQuaternion(node)) {
    return { x, y, z };
  }
  return anglesFromQuaternion(node.quaternion);
}

/**
 * Rotate a 3D node around one axis, without losing a rotation that was set via the quaternion.
 */
export function setAngle3D(
  node: Container3D,
  axis: keyof Angles,
  degrees: number,
) {
  node.angle = { ...getAngles3D(node), [axis]: degrees };
}

function matchesQuaternion({ rotation, quaternion: q }: Container3D) {
  const cx = Math.cos(rotation.x / 2);
  const cy = Math.cos(rotation.y / 2);
  const cz = Math.cos(rotation.z / 2);
  const sx = Math.sin(rotation.x / 2);
  const sy = Math.sin(rotation.y / 2);
  const sz = Math.sin(rotation.z / 2);
  const dot =
    q.x * (sx * cy * cz + cx * sy * sz) +
    q.y * (cx * sy * cz - sx * cy * sz) +
    q.z * (cx * cy * sz + sx * sy * cz) +
    q.w * (cx * cy * cz - sx * sy * sz);
  // q and -q are the same rotation
  return Math.abs(dot) / Math.hypot(q.x, q.y, q.z, q.w) > 1 - 1e-9;
}

function anglesFromQuaternion({ x, y, z, w }: Container3D["quaternion"]) {
  const s = 2 / (x * x + y * y + z * z + w * w);
  const sinY = Math.max(-1, Math.min(1, s * (x * z + w * y)));
  const angles: Angles = { x: 0, y: Math.asin(sinY) * RAD_TO_DEG, z: 0 };
  if (Math.abs(sinY) < 0.9999999) {
    angles.x =
      Math.atan2(s * (w * x - y * z), 1 - s * (x * x + y * y)) * RAD_TO_DEG;
    angles.z =
      Math.atan2(s * (w * z - x * y), 1 - s * (y * y + z * z)) * RAD_TO_DEG;
  } else {
    // Gimbal lock: x & z rotate around the same axis
    angles.x =
      Math.atan2(s * (y * z + w * x), 1 - s * (x * x + z * z)) * RAD_TO_DEG;
  }
  return angles;
}
