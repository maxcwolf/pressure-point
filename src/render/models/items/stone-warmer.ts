// The Stone Warmer model.

import * as THREE from 'three';

import { owned } from '../../disposal';
import { bevel, cyl, mat, partsOf, put, rbox, sph, torus, WOOD } from '../parts';
import { BRASS, CORNERS, lathe } from './craft';

/** Build the Stone Warmer model: a tiled brazier on turned feet, its copper bowl heaped with stones over the coals. */
export function buildStoneWarmer(g: THREE.Group) {
  for (const [sx, sz] of CORNERS) put(g, sph(0.05, 14), mat(BRASS, 0.3), sx * 0.27, 0.045, sz * 0.21);
  put(g, rbox(0.7, 0.4, 0.58, 0.04), mat(0x3c414b, 0.5), 0, 0.28, 0);
  // rows of dark glazed tiles round it
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 4; c++) {
      const tile = mat((r + c) % 2 ? 0x4e5560 : 0x5f6672, 0.24);
      put(g, bevel(0.148, 0.148, 0.02, 0.01), tile, -0.24 + c * 0.16, 0.2 + r * 0.16, 0.29);
      if (c < 3)
        for (const s of [-1, 1])
          put(g, bevel(0.02, 0.148, 0.148, 0.01), tile, s * 0.35, 0.2 + r * 0.16, -0.16 + c * 0.16);
    }
  put(g, rbox(0.78, 0.05, 0.66, 0.022), mat(WOOD, 0.45), 0, 0.5, 0);
  put(
    g,
    lathe('warmer-bowl', [
      [0, 0],
      [0.15, 0.01],
      [0.25, 0.09],
      [0.285, 0.2],
      [0.305, 0.225],
      [0.285, 0.24],
      [0.262, 0.21],
      [0.25, 0.19],
    ]),
    mat(0xc67b4e, 0.22),
    0,
    0.535,
    0,
  );
  for (const s of [-1, 1]) put(g, torus(0.055, 0.013), mat(BRASS, 0.25), s * 0.31, 0.68, 0);
  // each warmer owns its glow so it can cool independently
  const glow = owned(
    new THREE.MeshStandardMaterial({ color: 0x2b2b30, roughness: 0.5, emissive: 0xff5a1f, emissiveIntensity: 1 }),
  );
  partsOf(g).glow = glow;
  put(g, cyl(0.25, 0.25, 0.02, 24), glow, 0, 0.745, 0);
  for (const [x, z, r, y] of [
    [0, 0, 0.085, 0],
    [0.13, 0.08, 0.075, 0],
    [-0.13, 0.08, 0.078, 0],
    [0.06, -0.14, 0.078, 0],
    [-0.11, -0.1, 0.072, 0],
    [0.16, -0.05, 0.06, 0],
    [0.02, 0.15, 0.06, 0],
    [0.02, 0.02, 0.07, 0.055],
    [-0.06, 0.02, 0.05, 0.06],
  ] as const) {
    const stone = put(g, sph(r, 16), mat(0x33363c, 0.32), x, 0.79 + y, z);
    stone.scale.set(1.12, 0.52, 0.92);
    stone.rotation.y = x * 9 + z * 5;
  }
}
