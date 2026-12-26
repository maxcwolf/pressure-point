// The Aquarium model.

import * as THREE from 'three';

import { owned } from '../../disposal';
import {
  bevel,
  capsule,
  CHROME,
  CREAM,
  cyl,
  DARK,
  mat,
  partsOf,
  put,
  rbox,
  soft,
  sph,
  torus,
  WHITE,
  WOOD,
  WOOD_DARK,
} from '../parts';
import { BRASS } from './craft';
import { fishShape, idle, idling, keepApart } from './idle';

/** The fish: where each swims and its color, warm against the blue so they show from above. */
const FISH: readonly (readonly [x: number, y: number, z: number, color: number])[] = [
  [-0.5, 1.02, 0.05, 0xf4a261],
  [0.25, 1.16, -0.08, 0xf2c14e],
  [0.58, 0.92, 0.08, 0xe76f51],
  [-0.12, 0.84, -0.04, 0xf2c14e],
];

/** The top of the water, a little under the rim. */
const SURFACE = 1.32;

/**
 * Build the Aquarium model: a glass tank of blue water on a wooden stand, open at the top under a thin dark rim, so the
 * game's camera, high above, looks down into the water at the fish.
 */
export function buildAquarium(g: THREE.Group) {
  put(g, soft(1.8, 0.6, 0.6), mat(WOOD), 0, 0.3, 0);
  // the water is see-through, so it gets a material of its own rather than a shared solid one
  const water = owned(
    new THREE.MeshStandardMaterial({
      color: 0x3a9fdc,
      emissive: 0x2a8fc4,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.5,
      roughness: 0.05,
    }),
  );
  put(g, rbox(1.76, SURFACE - 0.6, 0.56, 0.02), water, 0, (SURFACE + 0.6) / 2, 0).castShadow = false;
  put(g, rbox(1.74, 0.06, 0.54, 0.02), mat(0xe9d8a6, 0.9), 0, 0.64, 0);
  // a thin dark frame round the glass, along its foot and round the open top
  const frame = mat(DARK);
  for (const y of [0.62, 1.42]) {
    for (const z of [-0.29, 0.29]) put(g, rbox(1.82, 0.045, 0.035, 0.012), frame, 0, y, z);
    for (const x of [-0.89, 0.89]) put(g, rbox(0.035, 0.045, 0.62, 0.012), frame, x, y, 0);
  }
  // fronds of weed, rounded at their tips, leaning a little in the water
  for (const [x, h, lean] of [
    [-0.75, 0.4, 0.12],
    [-0.66, 0.26, -0.2],
    [0.7, 0.3, -0.1],
    [0.1, 0.22, 0.15],
  ] as const)
    put(g, capsule(0.035, h - 0.07), mat(0x4f9a55, 0.8), x, 0.67 + h / 2, -0.15).rotation.z = lean;
  const swimmers: THREE.Object3D[] = [];
  for (const [x, y, z, color] of FISH) {
    if (idling()) {
      // each fish swims to and fro in its own time, body and tail as one
      const shape = fishShape('aquarium', 0.08, [1.7, 1, 0.8], rbox(0.05, 0.11, 0.03, 0.012), 0.16);
      swimmers.push(put(g, shape, idle(mat(color, 0.4, 0.6), { kind: 'swim', by: 0.09, pace: 0.55 }), x, y, z));
      continue;
    }
    const fish = put(g, sph(0.08, 12), mat(color, 0.4, 0.6), x, y, z);
    fish.scale.set(1.7, 1, 0.8);
    put(g, rbox(0.05, 0.11, 0.03, 0.012), mat(color, 0.4, 0.6), x - 0.16, y, z);
  }
  keepApart(g, swimmers);
  // bubbles rising from the corner
  const bubbles = new THREE.Group();
  for (let i = 0; i < 3; i++) put(bubbles, sph(0.035, 8), mat(WHITE, 0.2), 0, 0, 0).castShadow = false;
  bubbles.position.set(0.78, 0.72, 0.1);
  g.add(bubbles);
  partsOf(g).puffs = bubbles;
  const panel = mat(0xc58f58, 0.4);
  put(g, rbox(1.88, 0.05, 0.66, 0.018), mat(WOOD_DARK, 0.4), 0, 0.03, 0);
  put(g, rbox(1.88, 0.045, 0.66, 0.018), mat(WOOD_DARK, 0.4), 0, 0.59, 0);
  for (let i = 0; i < 3; i++) {
    put(g, bevel(0.54, 0.44, 0.016, 0.008), panel, -0.59 + i * 0.59, 0.31, 0.302);
    put(g, sph(0.018, 10), mat(BRASS, 0.3), -0.59 + i * 0.59 + (i === 1 ? -0.2 : 0.2), 0.34, 0.318);
  }
  for (let i = 0; i < 46; i++) {
    const [u, v] = [Math.abs(Math.sin(i * 7.3)), Math.abs(Math.sin(i * 3.7 + 1))];
    put(
      g,
      sph(0.022 + 0.014 * v, 8),
      mat([0xf2dfb4, 0xd9b98a, 0xc7d6d2, 0xe8b7a2][i % 4] ?? CREAM, 0.6),
      -0.82 + ((i * 0.618) % 1) * 1.64,
      0.675,
      -0.23 + u * 0.46,
    ).castShadow = false;
  }
  for (const [x, z, c, s] of [
    [-0.42, -0.1, 0xf07f6a, 1],
    [0.45, 0.02, 0xe89ac0, 0.85],
    [0.32, -0.14, 0xf2b24a, 0.8],
  ] as const)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const arm = put(
        g,
        capsule(0.02 * s, 0.13 * s),
        mat(c, 0.6),
        x + Math.cos(a) * 0.045 * s,
        0.76 * 1 + 0.02 * (i % 2),
        z + Math.sin(a) * 0.045 * s,
      );
      arm.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      put(g, sph(0.026 * s, 10), mat(c, 0.6), x + Math.cos(a) * 0.1 * s, 0.76 + 0.085 * s, z + Math.sin(a) * 0.1 * s);
    }
  for (const s of [-1, 1]) put(g, rbox(0.07, 0.2, 0.09, 0.02), mat(0xb7ae9f, 0.9), -0.02 + s * 0.1, 0.76, 0.06);
  put(g, torus(0.1, 0.04), mat(0xb7ae9f, 0.9), -0.02, 0.86, 0.06);
  for (const s of [-1, 1]) put(g, cyl(0.014, 0.014, 0.14, 10), mat(CHROME, 0.25), s * 0.7, 1.49, -0.27);
  put(g, rbox(1.5, 0.045, 0.1, 0.02), mat(0x2f343c, 0.4), 0, 1.57, -0.24);
  put(g, bevel(1.42, 0.012, 0.07, 0.004), mat(0xdff4ff, 0.3, 1.1), 0, 1.545, -0.24);
}
