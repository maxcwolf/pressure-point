// The Sink model.

import type * as THREE from 'three';

import { bevel, capsule, CHROME, cyl, mat, put, rbox, torus, WHITE } from '../parts';
import { bottle, BRASS, lathe } from './craft';

/** Build the Sink model: a tiled splashback, a square mirror in a brass frame, a round basin on a pedestal, taps and soap. */
export function buildSink(g: THREE.Group) {
  put(g, bevel(0.8, 1.7, 0.045, 0.012), mat(0x8fd3c1, 0.45), 0, 0.85, -0.46);
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 6; c++)
      put(
        g,
        bevel(0.118, 0.1, 0.014, 0.006),
        mat((r + c) % 2 ? 0xf6f1e6 : 0xd8efe8, 0.15),
        -0.305 + c * 0.122,
        0.9 + r * 0.104,
        -0.434,
      );
  put(g, bevel(0.56, 0.58, 0.03, 0.014), mat(BRASS, 0.3), 0, 1.37, -0.428);
  put(g, bevel(0.5, 0.52, 0.034, 0.008), mat(0xcdeaf4, 0.04), 0, 1.37, -0.424);
  for (const [x, y, l] of [
    [-0.07, 1.42, 0.3],
    [0.03, 1.36, 0.19],
  ] as const)
    put(g, bevel(0.022, l, 0.004, 0.002), mat(0xf4fcff, 0.1), x, y, -0.4055).rotation.z = -0.55;
  const china = mat(WHITE, 0.14);
  put(
    g,
    lathe('sink-foot', [
      [0, 0],
      [0.14, 0],
      [0.145, 0.03],
      [0.085, 0.1],
      [0.07, 0.4],
      [0.1, 0.64],
      [0.15, 0.7],
      [0, 0.7],
    ]),
    china,
    0,
    0,
    -0.18,
  );
  put(
    g,
    lathe('sink-basin', [
      [0, 0],
      [0.18, 0.01],
      [0.29, 0.1],
      [0.315, 0.16],
      [0.3, 0.18],
      [0.27, 0.165],
      [0.23, 0.1],
      [0, 0.06],
    ]),
    china,
    0,
    0.68,
    -0.17,
  ).scale.set(1.02, 1, 0.8);
  put(g, rbox(0.6, 0.05, 0.14, 0.02), china, 0, 0.835, -0.36);
  put(g, cyl(0.022, 0.022, 0.012, 16), mat(CHROME, 0.2), 0, 0.752, -0.17);
  const chrome = mat(CHROME, 0.18);
  put(g, cyl(0.018, 0.024, 0.14, 14), chrome, 0, 0.93, -0.35);
  put(g, torus(0.05, 0.014), chrome, 0, 0.99, -0.3).rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) {
    put(g, cyl(0.015, 0.02, 0.05, 12), chrome, s * 0.12, 0.885, -0.35);
    for (const a of [0, Math.PI / 2])
      put(g, capsule(0.008, 0.045), chrome, s * 0.12, 0.915, -0.35).rotation.set(Math.PI / 2, 0, a);
  }
  bottle(g, 0.22, 0.86, -0.35, 0xf2a7b8, 0.55, CHROME);
}
