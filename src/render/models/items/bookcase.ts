// The Bookcase model.

import type * as THREE from 'three';

import { leafBall } from '../../surroundings/foliage';
import { bevel, CREAM, cyl, mat, put, rbox, sph, WOOD_DARK } from '../parts';
import { bottle, BRASS } from './craft';

/** Build the Bookcase model: an open case with a cornice and a plinth, four shelves of bound books, jars and a trailing plant. */
export function buildBookcase(g: THREE.Group) {
  const wood = mat(WOOD_DARK, 0.4);
  put(g, rbox(1.84, 0.09, 0.42, 0.02), wood, 0, 0.045, -0.25);
  put(g, bevel(1.78, 1.6, 0.03, 0.008), mat(0x6f4529, 0.6), 0, 0.82, -0.435);
  for (const x of [-0.88, 0, 0.88]) put(g, bevel(0.05, 1.56, 0.38, 0.014), wood, x, 0.83, -0.25);
  put(g, rbox(1.9, 0.07, 0.46, 0.025), wood, 0, 1.63, -0.24);
  put(g, bevel(1.84, 0.03, 0.43, 0.01), mat(BRASS, 0.35), 0, 1.585, -0.24);
  for (const y of [0.1, 0.6, 1.1]) put(g, bevel(1.76, 0.035, 0.37, 0.012), wood, 0, y, -0.25);
  const spines = [0xb5523e, 0x2f7f7a, 0xe9c46a, 0x6d597a, 0x4d7ea8, 0xe76f51, 0x8ab17d, 0xb56576, 0x3a4a63, 0xc9b38a];
  for (let shelf = 0; shelf < 3; shelf++)
    for (const side of [-1, 1]) {
      let x = side < 0 ? -0.845 : 0.035;
      const end = x + (shelf === 1 && side > 0 ? 0.42 : shelf === 2 && side < 0 ? 0.5 : 0.8);
      for (let i = 0; x < end - 0.05; i++) {
        const w = 0.042 + ((i * 3 + shelf + side) % 4) * 0.012;
        const h = 0.27 + ((i * 5 + shelf * 2) % 4) * 0.035;
        const y = 0.12 + shelf * 0.5 + h / 2;
        put(
          g,
          bevel(w, h, 0.24, 0.01),
          mat(spines[(i * 7 + shelf * 3 + side + 1) % spines.length] ?? CREAM, 0.55),
          x + w / 2,
          y,
          -0.23,
        ).castShadow = false;
        put(g, bevel(w + 0.002, 0.012, 0.243, 0.002), mat(0xe8c982, 0.4), x + w / 2, y + h * 0.3, -0.23).castShadow =
          false;
        x += w + 0.004;
      }
    }
  put(g, sph(0.085, 20), mat(0x4a9fc4, 0.3), 0.58, 0.74, -0.2);
  put(g, cyl(0.05, 0.06, 0.03, 18), mat(BRASS, 0.3), 0.58, 0.635, -0.2);
  put(g, cyl(0.06, 0.045, 0.12, 18), mat(0xf2ece0, 0.3), -0.2, 1.18, -0.2);
  put(g, leafBall(4, 40, 0.8, 0.42), mat(0x58a85c, 0.6), -0.2, 1.32, -0.18).scale.setScalar(0.12);
  bottle(g, 0.76, 0.62, -0.2, 0x7a5aa8, 0.9);
}
