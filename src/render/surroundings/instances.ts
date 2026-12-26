// What the surroundings are put together from: many copies of one shape in one draw, each placed, sized and colored its
// own way, and what moves among them, the wheel, the boats, the cars and the water, by the scenery's own clock.

import * as THREE from 'three';

/** One copy: where it stands, how big it is each way, how it is turned about each axis, and its color. */
export interface Copy {
  x: number;
  y?: number;
  z: number;
  sx?: number;
  sy?: number;
  sz?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  color?: number;
}

const at = new THREE.Vector3();
const by = new THREE.Vector3();
const spin = new THREE.Quaternion();
const euler = new THREE.Euler();
const place = new THREE.Matrix4();
const tint = new THREE.Color();

/** Draw every copy of a shape in one go, casting and catching shadows, and there to be looked at only. */
export function copies(
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  list: readonly Copy[],
  shadow = true,
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  mesh.count = list.length;
  list.forEach(({ x, y = 0, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, color }, i) => {
    place.compose(at.set(x, y, z), spin.setFromEuler(euler.set(rx, ry, rz)), by.set(sx, sy, sz));
    mesh.setMatrixAt(i, place);
    if (color !== undefined) mesh.setColorAt(i, tint.setHex(color));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  /** Scenery is not there to be clicked: a click goes through to what is behind it. */
  mesh.raycast = () => undefined;
  return mesh;
}

/** What a piece of scenery does at a moment of the scenery's clock, in seconds. */
export type Tick = (t: number) => void;

/** Have something in the scenery move by its clock. */
export function moves(o: THREE.Object3D, tick: Tick) {
  o.userData.tick = tick;
}

/** The clock the water reads as it is drawn, in seconds. */
export const WATER_TIME = { value: 0 };

/** Everything under a root that moves, to be moved on together each frame (`run`). */
export function moversOf(root: THREE.Object3D): Tick[] {
  const ticks: Tick[] = [];
  root.traverse((o) => {
    const tick = o.userData.tick as Tick | undefined;
    if (tick) ticks.push(tick);
  });
  return ticks;
}

/** Move the water and everything that moves on to a moment of the scenery's clock. */
export function run(ticks: readonly Tick[], t: number) {
  WATER_TIME.value = t;
  for (const tick of ticks) tick(t);
}
