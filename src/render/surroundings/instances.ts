// What the surroundings are put together from: many copies of one shape in one draw, each placed, sized and colored its
// own way, and what moves among them: the cars, the boats, the ducks and the wheel by the game's clock, so they stop
// and hurry with it, and the water, the smoke and whatever the wind turns by the weather's, which never stops.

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

/**
 * What a piece of scenery does at a moment: `t` seconds by the game's clock, which stands still while the game is paused
 * and runs as fast as it does, and `air` seconds by the weather's, which is real time.
 */
export type Tick = (t: number, air: number) => void;

/** Have something in the scenery move by the clocks. */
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

/** Move the water and everything that moves on to a moment of the game's clock, and of the weather's. */
export function run(ticks: readonly Tick[], t: number, air: number) {
  WATER_TIME.value = air;
  for (const tick of ticks) tick(t, air);
}
