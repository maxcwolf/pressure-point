// The Squishy Couch model.

import type * as THREE from 'three';

import { bevel, capsule, cyl, mat, put, rbox, WOOD_DARK } from '../parts';

/** Build the Squishy Couch model: a deep sofa with rolled arms, turned feet, a throw and cushions. */
export function buildSofa(g: THREE.Group) {
  const body = mat(0xc4604d, 0.88);
  const seat = mat(0xd97f68, 0.88);
  for (const x of [-0.82, 0.82])
    for (const z of [-0.34, 0.14]) put(g, cyl(0.035, 0.022, 0.1, 12), mat(WOOD_DARK, 0.4), x, 0.05, z);
  put(g, rbox(1.88, 0.24, 0.62, 0.07), body, 0, 0.21, -0.11);
  put(g, rbox(1.84, 0.56, 0.22, 0.1), body, 0, 0.56, -0.32);
  for (const x of [-0.86, 0.86]) {
    put(g, rbox(0.2, 0.3, 0.62, 0.07), body, x, 0.38, -0.11);
    put(g, capsule(0.105, 0.4), body, x, 0.54, -0.11).rotation.x = Math.PI / 2;
  }
  for (const x of [-0.375, 0.375]) {
    put(g, rbox(0.73, 0.13, 0.42, 0.055), seat, x, 0.375, -0.01);
    put(g, rbox(0.7, 0.36, 0.13, 0.06), seat, x, 0.6, -0.2).rotation.x = -0.14;
  }
  const a = put(g, rbox(0.3, 0.27, 0.12, 0.055), mat(0xf2c14e, 0.9), -0.58, 0.56, -0.08);
  a.rotation.set(-0.35, 0.3, 0.12);
  const b = put(g, rbox(0.28, 0.25, 0.12, 0.055), mat(0x3f9c94, 0.9), 0.6, 0.55, -0.09);
  b.rotation.set(-0.35, -0.3, -0.1);
  // a throw over one arm
  put(g, bevel(0.25, 0.02, 0.34, 0.01), mat(0xf4ead8, 0.95), 0.86, 0.652, -0.08);
  put(g, bevel(0.02, 0.2, 0.34, 0.009), mat(0xf4ead8, 0.95), 0.972, 0.55, -0.08);
}
