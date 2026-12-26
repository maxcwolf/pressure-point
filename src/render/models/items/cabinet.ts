// The Chart Cabinet model.

import type * as THREE from 'three';

import { leafBall } from '../../surroundings/foliage';
import { bevel, capsule, CHROME, cyl, mat, put, rbox } from '../parts';

/** Build the Chart Cabinet model: enameled steel, three drawers with label holders and handles, folders and a plant on top. */
export function buildCabinet(g: THREE.Group) {
  put(g, bevel(0.78, 0.05, 0.58, 0.015), mat(0x4a5f70, 0.5), 0, 0.025, -0.1);
  put(g, rbox(0.8, 1.04, 0.6, 0.025), mat(0x6f93ad, 0.36), 0, 0.57, -0.1);
  for (let i = 0; i < 3; i++) {
    const y = 0.23 + i * 0.335;
    put(g, bevel(0.72, 0.31, 0.03, 0.014), mat(0x8bb0c9, 0.34), 0, y, 0.205);
    put(g, capsule(0.013, 0.2), mat(CHROME, 0.25), 0, y - 0.02, 0.245).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) put(g, bevel(0.02, 0.02, 0.03, 0.006), mat(CHROME, 0.25), s * 0.11, y - 0.02, 0.23);
    put(g, bevel(0.16, 0.06, 0.012, 0.004), mat(CHROME, 0.25), 0, y + 0.085, 0.222);
    put(g, bevel(0.14, 0.042, 0.014, 0.003), mat(0xfaf5e8, 0.8), 0, y + 0.085, 0.223);
  }
  put(g, cyl(0.018, 0.018, 0.012, 12), mat(CHROME, 0.25), 0.31, 1.03, 0.226).rotation.x = Math.PI / 2;
  for (const [i, c] of [0xe9c46a, 0xe76f51, 0xf3ead6].entries())
    put(g, bevel(0.36, 0.025, 0.28, 0.008), mat(c, 0.75), -0.14, 1.105 + i * 0.026, -0.1).rotation.y = (i - 1) * 0.09;
  put(g, cyl(0.075, 0.055, 0.12, 18), mat(0xf2ece0, 0.3), 0.23, 1.15, -0.12);
  put(g, leafBall(5, 40, 0.7, 0.4), mat(0x58a85c, 0.6), 0.23, 1.27, -0.12).scale.setScalar(0.105);
}
