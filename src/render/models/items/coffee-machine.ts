// The Espresso Machine model.

import type * as THREE from 'three';

import { bevel, capsule, CHROME, cyl, DARK, GLASS, mat, put, rbox, torus, WHITE, WOOD_DARK } from '../parts';
import { BRASS, TEAL } from './craft';

/** Build the Espresso Machine model: an espresso machine with twin groups, gauges and a rail of cups, on a paneled counter. */
export function buildCoffeeMachine(g: THREE.Group) {
  put(g, rbox(0.86, 0.08, 0.52, 0.02), mat(DARK, 0.6), 0, 0.04, -0.12);
  put(g, rbox(0.9, 0.72, 0.58, 0.02), mat(WOOD_DARK, 0.42), 0, 0.44, -0.12);
  for (const s of [-1, 1]) {
    put(g, bevel(0.4, 0.6, 0.02, 0.01), mat(0x7d4f30, 0.42), s * 0.215, 0.44, 0.175);
    put(g, capsule(0.009, 0.09), mat(BRASS, 0.28), s * 0.05, 0.55, 0.195);
  }
  put(g, rbox(0.98, 0.05, 0.7, 0.02), mat(0xf2ebdc, 0.22), 0, 0.825, -0.12);
  const steel = mat(CHROME, 0.2);
  put(g, bevel(0.56, 0.05, 0.4, 0.015), steel, -0.06, 0.875, -0.16);
  put(g, rbox(0.56, 0.36, 0.22, 0.045), mat(0xc4453a, 0.22), -0.06, 1.07, -0.26);
  put(g, rbox(0.56, 0.15, 0.4, 0.045), mat(0xc4453a, 0.22), -0.06, 1.19, -0.17);
  put(g, bevel(0.5, 0.012, 0.3, 0.005), steel, -0.06, 0.905, -0.1);
  for (const x of [-0.19, 0.07]) {
    put(g, cyl(0.045, 0.045, 0.06, 18), steel, x, 1.09, -0.04);
    put(g, cyl(0.05, 0.05, 0.025, 18), steel, x, 1.052, -0.04);
    put(g, capsule(0.015, 0.09), mat(DARK, 0.4), x, 1.05, 0.065).rotation.x = Math.PI / 2;
    put(g, cyl(0.007, 0.007, 0.03, 8), steel, x, 1.025, -0.04);
    put(g, cyl(0.036, 0.026, 0.055, 18), mat(WHITE, 0.25), x, 0.94, -0.04);
    put(g, cyl(0.045, 0.045, 0.008, 18), mat(WHITE, 0.25), x, 0.914, -0.04);
  }
  put(g, cyl(0.035, 0.035, 0.014, 20), mat(0xf7f3e8, 0.3), -0.06, 1.2, 0.034).rotation.x = Math.PI / 2;
  put(g, torus(0.036, 0.006), steel, -0.06, 1.2, 0.038);
  put(g, capsule(0.008, 0.16), steel, 0.235, 1.02, -0.02).rotation.x = -0.15;
  for (let i = 0; i < 4; i++)
    put(g, cyl(0.036, 0.027, 0.05, 16), mat(i % 2 ? TEAL : WHITE, 0.25), -0.25 + i * 0.115, 1.292, -0.18);
  // the grinder, its hopper full of beans
  put(g, rbox(0.13, 0.2, 0.16, 0.03), mat(0x2f343c, 0.35), 0.34, 0.95, -0.16);
  put(g, cyl(0.075, 0.045, 0.14, 18), GLASS, 0.34, 1.12, -0.16);
  put(g, cyl(0.062, 0.042, 0.08, 18), mat(0x4b2f20, 0.6), 0.34, 1.095, -0.16);
  put(g, cyl(0.078, 0.078, 0.016, 18), mat(0x2f343c, 0.35), 0.34, 1.196, -0.16);
}
