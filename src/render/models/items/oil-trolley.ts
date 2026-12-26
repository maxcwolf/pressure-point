// The Oil Cart model.

import type * as THREE from 'three';

import { cyl, mat, put, torus, WHITE } from '../parts';
import { bottle, BRASS, cart, towels } from './craft';

/** A towel rolled up, its spiral showing at the end that faces out. */
function roll(g: THREE.Group, x: number, y: number, z: number, r: number, long: number, color: number) {
  const m = mat(color, 0.92);
  put(g, cyl(r, r, long, 20), m, x, y, z).rotation.x = Math.PI / 2;
  for (const k of [0.92, 0.6, 0.28]) put(g, torus(r * k, r * 0.13), m, x, y, z + long / 2);
}

/** Build the Oil Cart model: brass and glass on a tiled tray, towels rolled below. */
export function buildOilTrolley(g: THREE.Group) {
  cart(g, mat(BRASS, 0.3), mat(0xf4eee2, 0.35), 0.74);
  [0xc98a3a, 0x6f9e6b, 0xd99ab0, 0x86b0cf].forEach((c, i) =>
    bottle(g, -0.22 + i * 0.13, 0.755, -0.09 + (i % 2) * 0.05, c, i % 2 ? 0.95 : 1.15),
  );
  put(g, cyl(0.05, 0.04, 0.05, 18), mat(0xf2ece0, 0.3), 0.18, 0.78, 0.12);
  put(g, cyl(0.045, 0.045, 0.008, 18), mat(0xd9a441, 0.12), 0.18, 0.806, 0.12);
  towels(g, -0.12, 0.755, 0.13, 0.24, 0.13, [WHITE, 0xe8d3b0]);
  for (const [i, c] of [WHITE, 0xf0dcc0, WHITE].entries()) roll(g, -0.17 + i * 0.165, 0.395, 0, 0.074, 0.34, c);
}
