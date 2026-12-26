// The Potted Plant model.

import * as THREE from 'three';

import { owned } from '../../disposal';
import { broadLeaves, fronds, swordTuft } from '../../surroundings/foliage';
import { capsule, cyl, mat, MEMBER_MIN, partsOf, put, sph, torus, WOOD } from '../parts';
import { BRASS, lathe } from './craft';
import { idleOwn } from './idle';

/** How many kinds of plant there are, a potted plant's looks: a round bush, broad leaves, a snake plant and a palm. */
export const PLANTS = 4;

/** The soft round bush of leaves, in a terracotta pot with a lip. */
function bush(g: THREE.Group, leaf: THREE.Material) {
  const pot = mat(0xc8744f);
  put(g, cyl(0.24, 0.18, 0.32), pot, 0, 0.16, 0);
  put(g, cyl(0.27, 0.26, 0.07), pot, 0, 0.33, 0);
  put(g, cyl(0.23, 0.23, 0.03), mat(0x5a4332), 0, 0.36, 0);
  put(g, cyl(MEMBER_MIN / 2, MEMBER_MIN / 2 + 0.01, 0.3), mat(0x6b4f33), 0, 0.5, 0);
  const blobs: [number, number, number, number][] = [
    [0, 0.8, 0, 0.22],
    [0.17, 0.66, 0.05, 0.17],
    [-0.16, 0.68, -0.04, 0.17],
    [0.02, 0.64, -0.17, 0.16],
    [-0.03, 0.63, 0.17, 0.16],
  ];
  for (const [x, y, z, r] of blobs) put(g, sph(r, 12), leaf, x, y, z);
}

/** The pots the other kinds stand in: white china on wooden feet, a tall blue one with a brass band, and a basket. */
function pot(g: THREE.Group, kind: number) {
  const soil = mat(0x4d3727, 0.95);
  if (kind === 1) {
    put(
      g,
      lathe('pot-round', [
        [0.0, 0.03],
        [0.14, 0.03],
        [0.25, 0.12],
        [0.27, 0.24],
        [0.23, 0.36],
        [0.215, 0.375],
        [0.2, 0.35],
      ]),
      mat(0xf2ece0, 0.32),
    );
    for (const a of [0.5, 2.6, 4.7])
      put(g, capsule(0.02, 0.05), mat(WOOD, 0.5), Math.cos(a) * 0.13, 0.03, Math.sin(a) * 0.13);
  } else if (kind === 2) {
    put(
      g,
      lathe('pot-tall', [
        [0.0, 0],
        [0.16, 0],
        [0.17, 0.02],
        [0.245, 0.35],
        [0.25, 0.375],
        [0.225, 0.38],
        [0.215, 0.34],
      ]),
      mat(0x2d7f86, 0.28),
    );
    put(g, torus(0.205, 0.012), mat(BRASS, 0.35), 0, 0.17, 0).rotation.x = Math.PI / 2;
  } else {
    // a woven basket: rings of cane, one over another
    for (let i = 0; i < 6; i++)
      put(
        g,
        torus(0.2 + 0.03 * Math.sin((i / 5) * Math.PI), 0.034),
        mat(i % 2 ? 0xc99c62 : 0xb98a52, 0.85),
        0,
        0.035 + i * 0.062,
        0,
      ).rotation.x = Math.PI / 2;
    put(g, cyl(0.2, 0.18, 0.33, 20), mat(0xa87a46, 0.9), 0, 0.18, 0);
  }
  put(g, cyl(0.215, 0.2, 0.03, 20), soil, 0, 0.345, 0).castShadow = false;
}

/** Build the Potted Plant model, of one of the kinds there are. */
export function buildPlant(g: THREE.Group, kind = 0) {
  // each plant owns its leaf material so it can wilt independently
  const leaf = idleOwn(owned(new THREE.MeshStandardMaterial({ color: 0x57a85a, roughness: kind ? 0.55 : 0.8 })), {
    kind: 'stir',
    from: kind ? 0.4 : 0.45,
    to: kind ? 1.2 : 1.05,
    by: 0.03,
    pace: 1.3,
  });
  partsOf(g).leaf = leaf;
  if (kind === 0) {
    bush(g, leaf);
    return;
  }
  pot(g, kind);
  if (kind === 1) put(g, broadLeaves(), leaf, 0, 0.34, 0).scale.setScalar(0.95);
  else if (kind === 2) put(g, swordTuft(), leaf, 0, 0.34, 0).scale.setScalar(0.92);
  else put(g, fronds(9, 0.78, 0.22, 1.35, 5), leaf, 0, 0.33, 0);
}
