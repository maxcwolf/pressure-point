// The Bench model.

import type * as THREE from 'three';

import { at } from '../../../core/util';
import { capsule, mat, put, rbox, sph, WOOD } from '../parts';

/** The colors a bench's cushion comes in, a bench's looks. */
const CUSHIONS = [0x2f9c95, 0xe08a4f, 0xd9b24a, 0x7f6bb3] as const;
export const BENCHES = CUSHIONS.length;

/** Build the Bench model: a slatted bench on curled iron legs, with a cushion at one end in one of its colors. */
export function buildBench(g: THREE.Group, kind = 0) {
  const iron = mat(0x2f343d, 0.42);
  for (const [i, z] of [-0.15, -0.035, 0.08, 0.17].entries())
    put(g, rbox(1.9, 0.045, i === 3 ? 0.05 : 0.095, 0.018), mat(WOOD, 0.5), 0, i === 3 ? 0.37 : 0.385, z);
  for (const [y, z] of [
    [0.56, -0.195],
    [0.68, -0.215],
    [0.8, -0.235],
  ] as const)
    put(g, rbox(1.9, 0.085, 0.04, 0.018), mat(WOOD, 0.5), 0, y, z).rotation.x = -0.16;
  for (const x of [-0.82, 0.82]) {
    put(g, rbox(0.055, 0.045, 0.42, 0.018), iron, x, 0.345, -0.01);
    put(g, capsule(0.028, 0.28), iron, x, 0.18, 0.15).rotation.x = 0.12;
    put(g, capsule(0.028, 0.3), iron, x, 0.18, -0.17).rotation.x = -0.12;
    put(g, capsule(0.024, 0.5), iron, x, 0.6, -0.245).rotation.x = -0.16;
    put(g, capsule(0.024, 0.32), iron, x, 0.56, -0.04).rotation.x = Math.PI / 2;
    put(g, capsule(0.022, 0.15), iron, x, 0.46, 0.12);
    put(g, sph(0.034, 12), iron, x, 0.565, 0.14);
  }
  const cloth = at(CUSHIONS, kind);
  const pillow = put(g, rbox(0.34, 0.28, 0.12, 0.055), mat(cloth, 0.9), kind % 2 ? 0.7 : -0.7, 0.55, -0.12);
  pillow.rotation.set(-0.3, kind % 2 ? -0.25 : 0.25, 0.06);
}
