// The Koi Pond model.

import * as THREE from 'three';

import { owned } from '../../disposal';
import { bevel, capsule, CREAM, cyl, mat, put, rbox, sph } from '../parts';
import { fishShape, idle, idling, keepApart } from './idle';

/** The koi: where each swims, which way it faces and its color. */
const KOI: readonly (readonly [x: number, z: number, angle: number, color: number])[] = [
  [-0.35, 0.2, 0.4, 0xf28c28],
  [0.3, -0.25, 2.6, 0xfbfaf6],
  [0.2, 0.35, -1.2, 0xe4572e],
];

/** Lily pads: where each floats and its size. */
const PADS: readonly (readonly [x: number, z: number, r: number])[] = [
  [0.45, 0.3, 0.13],
  [-0.4, -0.35, 0.11],
  [0.55, -0.05, 0.08],
];

/** Build the Koi Pond model. */
export function buildKoiPond(g: THREE.Group) {
  put(g, cyl(0.8, 0.8, 0.04, 28), mat(0x2d5a4c, 0.9), 0, 0.02, 0);
  // the water is see-through, so the fish show under it
  const water = owned(
    new THREE.MeshStandardMaterial({
      color: 0x6cc4c4,
      transparent: true,
      opacity: 0.3,
      roughness: 0.05,
    }),
  );
  put(g, cyl(0.78, 0.78, 0.02, 28), water, 0, 0.12, 0).castShadow = false;
  const swimmers: THREE.Object3D[] = [];
  for (const [x, z, angle, color] of KOI) {
    const fish = new THREE.Group();
    if (idling()) {
      // each koi noses to and fro and wags its tail, in its own time, body and tail as one
      const shape = fishShape('koi', 0.09, [2, 0.6, 0.9], rbox(0.1, 0.02, 0.13, 0.01), 0.2);
      swimmers.push(put(fish, shape, idle(mat(color, 0.4), { kind: 'swim', by: 0.1, pace: 0.4 }), 0, 0, 0));
    } else {
      put(fish, sph(0.09, 10), mat(color, 0.4), 0, 0, 0).scale.set(2, 0.6, 0.9);
      put(fish, rbox(0.1, 0.02, 0.13, 0.01), mat(color, 0.4), -0.2, 0, 0);
    }
    fish.position.set(x, 0.1, z);
    fish.rotation.y = angle;
    g.add(fish);
  }
  keepApart(g, swimmers);
  const pad = mat(0x5f9e4f, 0.7);
  for (const [x, z, r] of PADS) put(g, cyl(r, r, 0.01, 12), pad, x, 0.135, z).castShadow = false;
  put(g, sph(0.035, 8), mat(0xf4b6c2, 0.6), 0.45, 0.16, 0.3);
  // two courses of river stones round the water, reeds in two clumps, petals on the bigger pads and a stone lantern
  const grays = [0xb7ae9f, 0xa39a8d, 0xc6bdae, 0x8f8a82];
  for (let i = 0; i < 38; i++) {
    const a = (i / 19) * Math.PI * 2 + (i >= 19 ? 0.16 : 0);
    const inner = i >= 19;
    const [k, r] = [Math.abs(Math.sin(i * 12.9)), inner ? 0.75 : 0.83];
    const rock = put(
      g,
      sph(0.12 + 0.045 * k, 14),
      mat(grays[i % grays.length] ?? CREAM, 0.85),
      Math.cos(a) * r,
      inner ? 0.105 : 0.055,
      Math.sin(a) * r,
    );
    rock.scale.set(1.15, 0.62 + 0.2 * k, 0.86);
    rock.rotation.y = -a + Math.PI / 2 + k;
  }
  for (const [x, z, h, lean] of [
    [-0.62, 0.32, 0.5, 0.14],
    [-0.66, 0.24, 0.38, 0.3],
    [-0.57, 0.38, 0.42, -0.1],
    [-0.7, 0.34, 0.3, 0.4],
    [0.62, 0.42, 0.34, -0.25],
    [0.57, 0.48, 0.44, -0.08],
  ] as const) {
    put(g, cyl(0.004, 0.013, h, 6), mat(0x5f9e4f, 0.7), x, 0.1 + h / 2, z).rotation.z = lean;
    put(g, capsule(0.018, 0.07), mat(0x7a5232, 0.8), x - lean * h * 0.5, 0.1 + h, z).rotation.z = lean;
  }
  for (const [x, z] of [
    [0.45, 0.3],
    [-0.4, -0.35],
  ] as const)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = put(g, sph(0.03, 10), mat(0xf4a6bb, 0.6), x + Math.cos(a) * 0.03, 0.165, z + Math.sin(a) * 0.03);
      petal.scale.set(0.6, 1.1, 0.6);
      petal.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    }
  const stone = mat(0xa9a194, 0.9);
  const [lx, lz] = [0.64, -0.6];
  put(g, cyl(0.1, 0.12, 0.08, 6), stone, lx, 0.16, lz);
  put(g, cyl(0.045, 0.06, 0.2, 8), stone, lx, 0.3, lz);
  put(g, cyl(0.1, 0.07, 0.05, 6), stone, lx, 0.42, lz);
  put(g, cyl(0.055, 0.055, 0.1, 6), mat(0xffd693, 0.5, 1.1), lx, 0.49, lz);
  for (let i = 0; i < 6; i++)
    put(
      g,
      bevel(0.018, 0.1, 0.018, 0.004),
      stone,
      lx + Math.cos((i / 6) * Math.PI * 2) * 0.068,
      0.49,
      lz + Math.sin((i / 6) * Math.PI * 2) * 0.068,
    );
  put(g, cyl(0.03, 0.16, 0.09, 6), stone, lx, 0.58, lz);
  put(g, sph(0.028, 10), stone, lx, 0.64, lz);
}
