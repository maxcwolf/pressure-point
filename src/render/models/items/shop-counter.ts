// The Shop Counter model.

import type * as THREE from 'three';

import { bevel, CHROME, CREAM, cyl, mat, put, rbox, sph, WHITE, WOOD, WOOD_DARK } from '../parts';
import { bottle, BRASS, TEAL } from './craft';

/** Build the Shop Counter model: a shopfront of shelves under a striped valance, stock in jars and boxes, a till and a card reader. */
export function buildShopCounter(g: THREE.Group) {
  const wood = mat(WOOD_DARK, 0.4);
  put(g, rbox(1.8, 0.82, 0.44, 0.02), mat(0xefe5d2, 0.5), 0, 0.42, -0.12);
  put(g, rbox(1.84, 0.06, 0.7, 0.02), wood, 0, 0.03, 0);
  put(g, rbox(1.96, 0.06, 0.76, 0.026), mat(WOOD, 0.32), 0, 0.89, -0.02);
  for (const x of [-0.88, 0, 0.88]) put(g, bevel(0.045, 0.8, 0.22, 0.014), wood, x, 0.44, 0.22);
  put(g, bevel(1.76, 0.035, 0.22, 0.012), wood, 0, 0.44, 0.22);
  for (let i = 0; i < 14; i++)
    put(g, bevel(0.127, 0.085, 0.02, 0.008), mat(i % 2 ? 0xfaf3e4 : TEAL, 0.7), -0.826 + i * 0.127, 0.825, 0.335);
  const spines = [0xb5523e, 0x2f7f7a, 0xe9c46a, 0x6d597a, 0x4d7ea8, 0xe76f51, 0x8ab17d, 0xb56576];
  for (let i = 0; i < 12; i++) {
    const h = 0.23 + ((i * 5) % 4) * 0.025;
    const x = -0.81 + i * 0.062;
    put(g, bevel(0.052, h, 0.16, 0.008), mat(spines[i % spines.length] ?? CREAM, 0.6), x, 0.065 + h / 2, 0.22);
    put(g, bevel(0.054, 0.012, 0.162, 0.003), mat(0xf5e6bd, 0.5), x, 0.065 + h * 0.76, 0.22);
  }
  for (const [i, c] of [0xe7d3b1, TEAL, 0xe28a5b, 0xe7d3b1, 0x8a6fd1].entries()) {
    put(
      g,
      bevel(0.14, 0.11, 0.14, 0.012),
      mat(c, 0.7),
      0.12 + (i % 4) * 0.17 + (i > 3 ? 0.08 : 0),
      i > 3 ? 0.235 : 0.12,
      0.22,
    );
    put(
      g,
      bevel(0.144, 0.112, 0.024, 0.004),
      mat(0xf7efe0, 0.6),
      0.12 + (i % 4) * 0.17 + (i > 3 ? 0.08 : 0),
      i > 3 ? 0.235 : 0.12,
      0.22,
    );
  }
  for (const [i, c] of [0xb9a3e3, 0xf4c2d7, 0xa7d8e8, 0xb9a3e3].entries()) {
    for (const [dx, h, lean] of [
      [0, 0.17, 0],
      [0.03, 0.11, -0.3],
      [-0.03, 0.12, 0.25],
    ] as const)
      put(g, cyl(0.001, 0.034, h, 6), mat(c, 0.12, 0.18), -0.74 + i * 0.19 + dx, 0.46 + h / 2, 0.23).rotation.z = lean;
  }
  for (const [i, c] of [0xf4e4c8, 0xe8b8a0, 0xbcd6c0, 0xf4e4c8].entries()) {
    const x = 0.15 + i * 0.19;
    put(g, cyl(0.058, 0.058, 0.13, 20), mat(c, 0.3), x, 0.525, 0.23);
    put(g, cyl(0.06, 0.06, 0.05, 20), mat(0xfbf6ea, 0.8), x, 0.52, 0.23);
    put(g, cyl(0.06, 0.06, 0.018, 20), mat(BRASS, 0.3), x, 0.598, 0.23);
  }
  // on top: a till with keys and a screen, a card reader, a tray of tea lights, books and a dish of crystals
  put(g, rbox(0.38, 0.1, 0.32, 0.02), mat(0x2f343c, 0.4), -0.55, 0.97, -0.12);
  put(g, bevel(0.34, 0.2, 0.04, 0.014), mat(0x2f343c, 0.4), -0.55, 1.12, -0.05).rotation.x = 0.35;
  put(g, bevel(0.3, 0.15, 0.006, 0.003), mat(0x9fe3d2, 0.3, 0.55), -0.55, 1.127, -0.074).rotation.x = 0.35;
  put(g, bevel(0.3, 0.012, 0.01, 0.004), mat(CHROME, 0.3), -0.55, 0.97, -0.285);
  put(g, bevel(0.09, 0.03, 0.15, 0.012), mat(0x3f4650, 0.4), -0.24, 0.94, 0.12).rotation.x = 0.2;
  put(g, bevel(0.066, 0.004, 0.05, 0.002), mat(0x9fe3d2, 0.3, 0.6), -0.24, 0.96, 0.09).rotation.x = 0.2;
  for (const [i, c] of [0xb5523e, 0x3f7fb5, 0xe9c46a].entries()) {
    put(g, bevel(0.28, 0.042, 0.2, 0.008), mat(c, 0.6), 0.1, 0.942 + i * 0.044, -0.06).rotation.y = (i - 1) * 0.12;
    put(g, bevel(0.27, 0.03, 0.202, 0.004), mat(0xf8f2e4, 0.8), 0.104, 0.942 + i * 0.044, -0.058).rotation.y =
      (i - 1) * 0.12;
  }
  put(g, cyl(0.13, 0.09, 0.05, 24), mat(BRASS, 0.3), 0.46, 0.945, 0.04);
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI * 2;
    const r = i === 6 ? 0 : 0.07;
    put(
      g,
      sph(0.032, 8),
      mat([0xb9a3e3, 0xf4c2d7, 0xa7d8e8][i % 3] ?? WHITE, 0.12, 0.15),
      0.46 + Math.cos(a) * r,
      0.985,
      0.04 + Math.sin(a) * r,
    );
  }
  bottle(g, 0.7, 0.92, -0.18, 0x8a5a2c, 1);
  bottle(g, 0.83, 0.92, -0.14, 0x4f8a6b, 0.85);
}
