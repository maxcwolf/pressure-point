// The Sound Bath Mat model.

import * as THREE from 'three';

import { owned } from '../../disposal';
import { bevel, cyl, mat, partsOf, put, rbox, sph, torus, WOOD } from '../parts';
import { towels } from './craft';

/** Build the Sound Bath Mat model: a tufted futon with piped edges, a bolster, a folded blanket and an eye pillow. */
export function buildSoundMat(g: THREE.Group) {
  put(g, bevel(0.74, 0.03, 1.82, 0.014), mat(WOOD, 0.6), 0, 0.015, 0);
  put(g, rbox(0.7, 0.07, 1.76, 0.034), mat(0x5f9ea8, 0.9), 0, 0.055, 0);
  // each mat's cover is its own, so it can grow grimy on its own until it is cleaned
  const cover = owned(new THREE.MeshStandardMaterial({ color: 0xd9ecec, roughness: 0.8, metalness: 0 }));
  for (let i = 0; i < 5; i++) put(g, bevel(0.66, 0.035, 0.332, 0.016), cover, 0, 0.092, -0.68 + i * 0.34);
  partsOf(g).grime = cover;
  for (let i = 0; i < 4; i++)
    for (const x of [-0.2, 0, 0.2]) put(g, sph(0.013, 8), mat(0x3f7f8c, 0.7), x, 0.1, -0.51 + i * 0.34).scale.y = 0.6;
  const bolster = mat(0x3f7f8c, 0.9);
  put(g, cyl(0.08, 0.08, 0.5, 22), bolster, 0, 0.18, 0.45).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    put(g, torus(0.07, 0.013), mat(0xe6b866, 0.7), s * 0.25, 0.18, 0.45).rotation.y = Math.PI / 2;
    put(g, sph(0.018, 10), mat(0xe6b866, 0.7), s * 0.262, 0.18, 0.45);
  }
  towels(g, 0, 0.106, 0.76, 0.58, 0.24, [0xf2e6c8, 0xdca66a]);
  put(g, rbox(0.28, 0.12, 0.16, 0.055), mat(0xf7f0e2, 0.92), 0, 0.15, -0.74);
  put(g, bevel(0.2, 0.03, 0.08, 0.014), mat(0x7a5aa8, 0.8), 0.2, 0.125, -0.56);
}
