// The Lounger model.

import type * as THREE from 'three';

import { linensMaterial } from '../linens';
import { bevel, capsule, CREAM, cyl, mat, partsOf, put, rbox, sph, torus, WOOD_DARK } from '../parts';
import { BRASS, CORNERS } from './craft';

/** Build the Lounger model: a bent-wood daybed with a buttoned cushion, a bolster and a knitted throw. */
export function buildLounger(g: THREE.Group) {
  const wood = mat(WOOD_DARK, 0.4);
  for (const [sx, sz] of CORNERS) {
    const leg = put(g, cyl(0.038, 0.024, 0.2, 14), wood, sx * 0.31, 0.1, sz * 0.74);
    leg.rotation.set(sz * 0.16, 0, -sx * 0.12);
    put(g, cyl(0.026, 0.026, 0.03, 12), mat(BRASS, 0.3), sx * 0.322, 0.016, sz * 0.756);
  }
  for (const s of [-1, 1]) put(g, rbox(0.055, 0.09, 1.84, 0.025), wood, s * 0.37, 0.215, 0);
  put(g, bevel(0.72, 0.04, 1.8, 0.015), wood, 0, 0.21, 0);
  const cushion = mat(0x7f9bb3, 0.92);
  const piping = mat(0x5d7890, 0.8);
  for (const z of [-0.08, 0.35, 0.77]) {
    put(g, rbox(0.72, 0.15, 0.42, 0.06), cushion, 0, 0.305, z);
    for (const x of [-0.19, 0.19]) put(g, sph(0.017, 10), piping, x, 0.379, z).scale.y = 0.5;
  }
  const back = put(g, rbox(0.72, 0.15, 0.6, 0.06), cushion, 0, 0.38, -0.6);
  back.rotation.x = 0.32;
  for (const x of [-0.19, 0.19]) put(g, sph(0.017, 10), piping, x, 0.457, -0.56).scale.y = 0.5;
  put(g, cyl(0.075, 0.075, 0.5, 22), mat(CREAM, 0.92), 0, 0.51, -0.7).rotation.z = Math.PI / 2;
  for (const s of [-1, 1])
    put(g, torus(0.064, 0.012), mat(0xe6b866, 0.7), s * 0.25, 0.51, -0.7).rotation.y = Math.PI / 2;
  const blanket = linensMaterial(0xece2cc);
  put(g, rbox(0.77, 0.045, 0.46, 0.02), blanket, 0, 0.395, 0.66);
  put(g, rbox(0.77, 0.19, 0.045, 0.02), blanket, 0, 0.315, 0.905);
  for (const [i, c] of [0xe28a5b, 0x3f9c94, 0xe28a5b].entries())
    put(g, bevel(0.775, 0.012, 0.03, 0.005), mat(c, 0.9), 0, 0.416, 0.5 + i * 0.06);
  for (let i = 0; i < 13; i++) put(g, capsule(0.01, 0.035), mat(0xece2cc, 0.9), -0.36 + i * 0.06, 0.2, 0.912);
  partsOf(g).linens = blanket;
}
