// The Moxa Burner model.

import * as THREE from 'three';

import { cyl, LACQUER, mat, partsOf, put, sph, torus } from '../parts';
import { BRASS, lathe } from './craft';
import { idle } from './idle';

/** Build the Moxa Burner model: a bronze censer on a turned stand, two ringed handles, and smoldering sticks in ash. */
export function buildMoxaBurner(g: THREE.Group) {
  put(
    g,
    lathe('moxa-stand', [
      [0, 0],
      [0.25, 0],
      [0.26, 0.03],
      [0.14, 0.08],
      [0.045, 0.16],
      [0.075, 0.28],
      [0.04, 0.42],
      [0.1, 0.53],
      [0.15, 0.56],
      [0, 0.56],
    ]),
    mat(LACQUER, 0.3),
  );
  put(
    g,
    lathe('moxa-bowl', [
      [0, 0],
      [0.13, 0.005],
      [0.24, 0.08],
      [0.245, 0.14],
      [0.215, 0.175],
      [0.265, 0.205],
      [0.255, 0.22],
      [0.22, 0.2],
      [0.215, 0.19],
    ]),
    mat(0x2f6f6a, 0.28),
    0,
    0.555,
    0,
  );
  put(g, torus(0.245, 0.01), mat(BRASS, 0.28), 0, 0.665, 0).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    put(g, sph(0.026, 12), mat(BRASS, 0.28), s * 0.245, 0.68, 0);
    put(g, torus(0.036, 0.009), mat(BRASS, 0.28), s * 0.262, 0.638, 0);
  }
  put(g, cyl(0.218, 0.218, 0.02, 24), mat(0x9a948a, 0.95), 0, 0.75, 0);
  for (const [x, z, lean] of [
    [-0.07, 0.02, 0.2],
    [0.06, -0.04, -0.15],
    [0.01, 0.08, 0.05],
  ] as const) {
    put(g, cyl(0.015, 0.015, 0.21, 10), mat(0x7a5f3a, 0.9), x, 0.855, z).rotation.z = lean;
    put(g, cyl(0.0165, 0.0165, 0.03, 10), mat(0xb8b2a6, 0.95), x - lean * 0.1, 0.945, z).rotation.z = lean;
    put(
      g,
      sph(0.018, 10),
      idle(mat(0xff6a1f, 0.4, 1.3), { kind: 'breathe', by: 0.35, pace: 2.3 }),
      x - lean * 0.11,
      0.965,
      z,
    ).castShadow = false;
  }
  const smoke = new THREE.Group();
  for (let i = 0; i < 3; i++) put(smoke, sph(0.06, 12), mat(0xe8e4dc, 0.9, 0.2), 0, 0, 0).castShadow = false;
  smoke.position.y = 1.0;
  g.add(smoke);
  partsOf(g).puffs = smoke;
}
