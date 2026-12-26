// The Whiteboard model.

import type * as THREE from 'three';

import { bevel, capsule, cyl, DARK, mat, put, rbox, sph, torus } from '../parts';

/** Build the Whiteboard model: an aluminum frame on a wheeled easel, a lesson drawn in three pens, magnets and an eraser. */
export function buildWhiteboard(g: THREE.Group) {
  const metal = mat(0xb4bcc6, 0.28);
  put(g, rbox(1.84, 1.06, 0.045, 0.02), metal, 0, 1.15, -0.29);
  put(g, bevel(1.73, 0.95, 0.03, 0.006), mat(0xfcfcfa, 0.12), 0, 1.15, -0.262);
  put(g, bevel(1.4, 0.02, 0.1, 0.008), metal, 0, 0.625, -0.21);
  put(g, bevel(1.4, 0.035, 0.014, 0.005), metal, 0, 0.637, -0.163);
  for (const x of [-0.8, 0.8]) {
    put(g, cyl(0.024, 0.024, 1.6, 14), metal, x, 0.85, -0.32);
    put(g, rbox(0.05, 0.04, 0.5, 0.018), metal, x, 0.07, -0.3);
    for (const z of [-0.52, -0.08]) put(g, sph(0.034, 12), mat(DARK, 0.6), x, 0.034, z);
  }
  /** A stroke of pen. */
  const stroke = (x: number, y: number, l: number, turn: number, c: number, w = 0.016) =>
    put(g, capsule(w / 2, l), mat(c, 0.6), x, y, -0.244).rotation.set(0, 0, Math.PI / 2 + turn);
  const [red, blue, dark] = [0xe5484d, 0x3f7fb5, 0x3a4048];
  // a back, with where to press on it
  put(g, sph(0.095, 18), mat(0xf0c8a8, 0.7), -0.5, 1.46, -0.246).scale.z = 0.05;
  put(g, bevel(0.34, 0.5, 0.008, 0.004), mat(0xf0c8a8, 0.7), -0.5, 1.13, -0.247);
  stroke(-0.5, 1.13, 0.4, Math.PI / 2, 0xc98a6a, 0.012);
  for (const [dx, y] of [
    [-0.09, 1.28],
    [0.09, 1.28],
    [-0.08, 1.12],
    [0.08, 1.12],
    [-0.07, 0.97],
    [0.07, 0.97],
  ] as const) {
    put(g, torus(0.026, 0.006), mat(red, 0.6), -0.5 + dx, y, -0.241);
  }
  stroke(-0.16, 1.28, 0.24, 0.12, blue);
  stroke(-0.255, 1.29, 0.06, 0.8, blue);
  stroke(-0.255, 1.25, 0.06, -0.6, blue);
  stroke(0.45, 1.5, 0.52, 0, dark, 0.026);
  for (let i = 0; i < 5; i++) {
    put(g, sph(0.017, 10), mat(i % 2 ? blue : red, 0.6), 0.16, 1.36 - i * 0.115, -0.243).scale.z = 0.3;
    stroke(0.47 - (i % 2) * 0.06, 1.36 - i * 0.115, 0.46 - (i % 2) * 0.13, 0.01, dark, 0.014);
  }
  for (const [x, c] of [
    [-0.35, red],
    [-0.2, blue],
    [-0.05, 0x3bb273],
  ] as const)
    put(g, capsule(0.013, 0.09), mat(c, 0.4), x, 0.65, -0.205).rotation.z = Math.PI / 2;
  put(g, bevel(0.15, 0.045, 0.06, 0.012), mat(0x39424e, 0.8), 0.35, 0.658, -0.205);
  for (const [x, y, c] of [
    [0.78, 1.55, 0xf2c14e],
    [0.78, 1.47, red],
  ] as const)
    put(g, cyl(0.022, 0.022, 0.018, 16), mat(c, 0.3), x, y, -0.243).rotation.x = Math.PI / 2;
}
