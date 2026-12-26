// The Consultation Desk model.

import type * as THREE from 'three';

import { bevel, capsule, CHROME, cyl, GLASS, mat, put, rbox, torus, WHITE, WOOD, WOOD_DARK } from '../parts';
import { BRASS, deskChair } from './craft';

/** Build the Consultation Desk model: a partners' desk with panels, drawers and a leather top, a lamp, a computer and papers. */
export function buildConsultDesk(g: THREE.Group) {
  const wood = mat(WOOD_DARK, 0.4);
  const panel = mat(0x7d4f30, 0.42);
  put(g, rbox(1.76, 0.05, 0.68, 0.018), wood, 0, 0.03, 0);
  put(g, rbox(1.66, 0.6, 0.5, 0.02), wood, 0, 0.35, 0);
  for (const s of [-1, 1]) {
    put(g, rbox(0.5, 0.62, 0.68, 0.025), wood, s * 0.62, 0.35, 0);
    for (const f of [-1, 1])
      for (let i = 0; i < 3; i++) {
        put(g, bevel(0.42, 0.165, 0.018, 0.008), panel, s * 0.62, 0.15 + i * 0.19, f * 0.342);
        put(g, capsule(0.009, 0.09), mat(BRASS, 0.28), s * 0.62, 0.16 + i * 0.19, f * 0.362).rotation.z = Math.PI / 2;
      }
    put(g, bevel(0.018, 0.48, 0.52, 0.008), panel, s * 0.872, 0.35, 0);
  }
  put(g, rbox(1.92, 0.07, 0.84, 0.028), mat(WOOD, 0.36), 0, 0.7, 0);
  put(g, bevel(1.62, 0.012, 0.58, 0.004), mat(0x2f5d56, 0.5), 0, 0.733, 0);
  // the computer, with a keyboard, its screen lit on the consultant's side
  put(g, bevel(0.54, 0.36, 0.028, 0.014), mat(0x2b3038, 0.4), 0.45, 1.02, -0.05);
  put(g, bevel(0.5, 0.31, 0.006, 0.003), mat(0x9fd8ea, 0.3, 0.5), 0.45, 1.025, -0.067);
  put(g, bevel(0.045, 0.15, 0.03, 0.01), mat(CHROME, 0.3), 0.45, 0.81, -0.03);
  put(g, bevel(0.22, 0.014, 0.16, 0.006), mat(CHROME, 0.3), 0.45, 0.746, -0.04);
  put(g, bevel(0.38, 0.018, 0.13, 0.008), mat(0xf2efe8, 0.5), 0.42, 0.75, -0.24);
  // a banker's lamp
  put(g, cyl(0.065, 0.075, 0.022, 20), mat(BRASS, 0.28), 0.78, 0.75, 0.16);
  put(g, cyl(0.012, 0.012, 0.24, 10), mat(BRASS, 0.28), 0.78, 0.87, 0.16);
  put(g, capsule(0.055, 0.14), mat(0x2f8f6c, 0.25, 0.25), 0.78, 1.0, 0.16).rotation.z = Math.PI / 2;
  // papers, a pen, a mug and a jar of tongue depressors
  put(g, bevel(0.3, 0.012, 0.38, 0.004), mat(WHITE, 0.8), -0.5, 0.745, 0.05).rotation.y = 0.06;
  put(g, bevel(0.3, 0.012, 0.38, 0.004), mat(0xf6f1e6, 0.8), -0.49, 0.757, 0.05).rotation.y = -0.05;
  for (let i = 0; i < 6; i++)
    put(g, bevel(0.2 - (i % 3) * 0.03, 0.003, 0.012, 0.001), mat(0x8d99ae, 0.8), -0.51, 0.765, -0.08 + i * 0.045);
  put(g, capsule(0.007, 0.12), mat(0x2f6fb3, 0.4), -0.32, 0.752, 0.1).rotation.set(Math.PI / 2, 0, 0.5);
  put(g, cyl(0.043, 0.036, 0.09, 18), mat(0xe76f51, 0.35), 0.03, 0.782, 0.2);
  put(g, torus(0.026, 0.008), mat(0xe76f51, 0.35), 0.08, 0.785, 0.2);
  put(g, cyl(0.036, 0.036, 0.008, 18), mat(0x4b2f20, 0.3), 0.03, 0.822, 0.2);
  put(g, cyl(0.045, 0.045, 0.1, 18), GLASS, -0.14, 0.787, 0.24);
  for (let i = 0; i < 5; i++)
    put(g, bevel(0.014, 0.14, 0.004, 0.002), mat(WOOD, 0.6), -0.16 + i * 0.01, 0.81, 0.24).rotation.z = (i - 2) * 0.1;
  deskChair(g, -0.5, -0.88, -1, 0x3f7fb5);
  deskChair(g, -0.5, 0.88, 1, 0xe9a23b);
}
