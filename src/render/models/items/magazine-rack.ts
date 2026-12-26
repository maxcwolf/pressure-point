// The Magazine Rack model.

import * as THREE from 'three';

import { bevel, capsule, CREAM, mat, put, rbox, sph, WOOD } from '../parts';
import { BRASS } from './craft';

/** Build the Magazine Rack model: a spindled wooden rack with leaning covers, each with a masthead and a picture. */
export function buildMagazineRack(g: THREE.Group) {
  const wood = mat(WOOD, 0.42);
  for (const s of [-1, 1]) {
    put(g, rbox(0.05, 1.0, 0.36, 0.022), wood, s * 0.345, 0.5, -0.09);
    put(g, sph(0.035, 14), wood, s * 0.345, 1.02, -0.09);
  }
  put(g, bevel(0.66, 0.08, 0.04, 0.016), wood, 0, 0.93, -0.24);
  put(g, bevel(0.66, 0.86, 0.025, 0.01), mat(0xf1e8d6, 0.6), 0, 0.49, -0.25);
  const covers = [0xe76f51, 0x5fa8d3, 0xe9c46a, 0x8ab17d, 0xb56576, 0x2f7f7a];
  for (let row = 0; row < 3; row++) {
    put(g, bevel(0.64, 0.025, 0.26, 0.01), wood, 0, 0.19 + row * 0.28, -0.09);
    put(g, capsule(0.012, 0.62), mat(BRASS, 0.3), 0, 0.27 + row * 0.28, 0.05).rotation.z = Math.PI / 2;
    for (let c = 0; c < 2; c++) {
      const color = covers[(row * 2 + c) % covers.length] ?? CREAM;
      const issue = new THREE.Group();
      put(issue, bevel(0.25, 0.26, 0.018, 0.005), mat(0xfaf5ea, 0.8), 0.006, -0.004, -0.012);
      put(issue, bevel(0.25, 0.26, 0.014, 0.005), mat(color, 0.35), 0, 0, 0);
      put(issue, bevel(0.2, 0.04, 0.004, 0.002), mat(0xfdf8ec, 0.5), 0, 0.092, 0.0085);
      put(issue, sph(0.06, 18), mat(row % 2 ? 0xfdf0d0 : 0xf2c9a8, 0.5), c ? 0.03 : -0.03, -0.02, 0.007).scale.z = 0.06;
      put(issue, bevel(0.12, 0.014, 0.004, 0.002), mat(0xfdf8ec, 0.5), c ? -0.04 : 0.04, -0.1, 0.0085);
      issue.position.set(-0.15 + c * 0.3, 0.335 + row * 0.28, -0.03);
      issue.rotation.set(-0.27, 0, (row + c) % 2 ? 0.03 : -0.03);
      g.add(issue);
    }
  }
}
