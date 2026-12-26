// The Cupping Cart model.

import type * as THREE from 'three';

import { bevel, cyl, GLASS, LACQUER, mat, put, sph, WHITE, WOOD_DARK } from '../parts';
import { BRASS, cart, towels } from './craft';
import { idle } from './idle';

/** Build the Cupping Cart model: glass cups in a rack on lacquer and brass, with a lamp to warm them. */
export function buildCuppingCart(g: THREE.Group) {
  cart(g, mat(LACQUER, 0.3), mat(WOOD_DARK, 0.4), 0.72);
  put(g, bevel(0.46, 0.03, 0.34, 0.012), mat(WHITE, 0.85), -0.04, 0.752, 0);
  for (let i = 0; i < 6; i++) {
    const [x, z] = [-0.18 + (i % 3) * 0.14, -0.08 + Math.floor(i / 3) * 0.16];
    put(g, cyl(0.056, 0.056, 0.012, 20), mat(0xd6e6ea, 0.2), x, 0.772, z);
    put(g, sph(0.062, 18), GLASS, x, 0.803, z).scale.y = 1.05;
    put(g, sph(0.017, 10), mat(0xd6e6ea, 0.15), x, 0.873, z);
  }
  put(g, cyl(0.036, 0.046, 0.07, 16), mat(BRASS, 0.3), 0.23, 0.77, 0.08);
  put(
    g,
    sph(0.018, 10),
    idle(mat(0xffb347, 0.4, 1.6), { kind: 'flicker', by: 0.45, from: 0.8 }),
    0.23,
    0.83,
    0.08,
  ).scale.y = 1.7;
  towels(g, -0.02, 0.32, 0, 0.42, 0.3, [WHITE, 0xb5523e, WHITE]);
}
