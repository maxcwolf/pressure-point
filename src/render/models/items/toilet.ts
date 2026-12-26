// The Toilet Stall model.

import * as THREE from 'three';

import { owned } from '../../disposal';
import { bevel, capsule, CHROME, cyl, mat, partsOf, put, rbox, torus, WHITE } from '../parts';
import { lathe } from './craft';

/** Build the Toilet Stall model: its stall of tongue-and-groove boards on a rail, a shaped pan, a lid, a cistern with a handle and a roll. */
export function buildToilet(g: THREE.Group) {
  const wall = mat(0x8fd3c1, 0.45);
  const rail = mat(0xf4efe2, 0.4);
  put(g, bevel(1.0, 1.14, 0.045, 0.012), wall, 0, 0.62, -0.465);
  for (let i = 0; i < 7; i++)
    put(g, bevel(0.012, 1.08, 0.012, 0.004), mat(0x79bfac, 0.5), -0.36 + i * 0.12, 0.62, -0.44);
  for (const s of [-1, 1]) {
    put(g, bevel(0.045, 1.1, 0.95, 0.012), wall, s * 0.475, 0.63, 0.005);
    put(g, rbox(0.075, 0.05, 0.98, 0.018), rail, s * 0.475, 1.2, 0.005);
    put(g, rbox(0.06, 1.2, 0.06, 0.018), rail, s * 0.475, 0.6, 0.46);
    put(g, cyl(0.02, 0.02, 0.08, 10), mat(CHROME, 0.25), s * 0.475, 0.04, -0.36);
  }
  put(g, rbox(1.0, 0.05, 0.075, 0.018), rail, 0, 1.2, -0.465);
  // each toilet's porcelain is its own, so it can grow grimy on its own until it is cleaned; the pan sits back, so a
  // sitter's legs hang in front of it
  const china = owned(new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.16, metalness: 0 }));
  put(
    g,
    lathe('pan', [
      [0, 0],
      [0.13, 0],
      [0.135, 0.03],
      [0.09, 0.1],
      [0.1, 0.18],
      [0.185, 0.29],
      [0.195, 0.335],
      [0.16, 0.345],
      [0.12, 0.28],
      [0, 0.22],
    ]),
    china,
    0,
    0,
    -0.09,
  ).scale.set(0.95, 1, 1.12);
  put(g, torus(0.158, 0.034), china, 0, 0.352, -0.09).rotation.x = Math.PI / 2;
  put(g, cyl(0.1, 0.1, 0.01, 24), mat(0x9fd6e8, 0.08), 0, 0.27, -0.09);
  put(g, rbox(0.36, 0.38, 0.045, 0.02), china, 0, 0.56, -0.255).rotation.x = -0.12;
  put(g, rbox(0.46, 0.33, 0.17, 0.045), china, 0, 0.62, -0.36);
  put(g, rbox(0.49, 0.045, 0.2, 0.02), china, 0, 0.8, -0.355);
  put(g, capsule(0.012, 0.05), mat(CHROME, 0.2), -0.17, 0.72, -0.265).rotation.z = Math.PI / 2;
  put(g, cyl(0.055, 0.055, 0.1, 20), mat(WHITE, 0.95), 0.4, 0.56, 0.1).rotation.z = Math.PI / 2;
  put(g, bevel(0.09, 0.09, 0.006, 0.002), mat(WHITE, 0.95), 0.4, 0.49, 0.155);
  partsOf(g).grime = china;
}
