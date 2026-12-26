// The Massage Table model.

import * as THREE from 'three';

import { linensMaterial } from '../linens';
import { bevel, capsule, CHROME, CREAM, mat, partsOf, put, sph, torus, WOOD_DARK } from '../parts';
import { treatmentTable } from './craft';

/** Build the Massage Table model. */
export function buildMassageTable(g: THREE.Group) {
  treatmentTable(g, 0xb9a1e0, WOOD_DARK);
  const linens = linensMaterial(0xb9a1e0);
  put(g, bevel(0.8, 0.035, 0.62, 0.016), linens, 0, 0.652, 0.5);
  put(g, bevel(0.79, 0.02, 0.12, 0.009), mat(0xfbf6ec, 0.92), 0, 0.672, 0.21);
  for (const x of [-0.397, 0.397]) put(g, bevel(0.018, 0.16, 0.6, 0.008), linens, x, 0.575, 0.5);
  const cradle = put(g, torus(0.13, 0.058), mat(CREAM, 0.72), 0, 0.59, -0.8);
  cradle.rotation.x = Math.PI / 2;
  put(g, capsule(0.018, 0.12), mat(CHROME, 0.3), 0, 0.53, -0.68).rotation.x = Math.PI / 2;
  const stones = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const stone = put(stones, sph(0.075, 14), mat(0x2f3136, 0.35), i % 2 ? 0.03 : -0.03, 0.95, -0.2 + i * 0.15);
    stone.scale.y = 0.5;
  }
  stones.visible = false;
  g.add(stones);
  partsOf(g).session = { stone: stones };
  partsOf(g).linens = linens;
}
