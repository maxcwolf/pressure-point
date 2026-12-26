// The Fire Extinguisher model.

import * as THREE from 'three';

import { owned } from '../../disposal';
import { bevel, CHROME, cyl, mat, put, torus } from '../parts';
import { lathe } from './craft';

/** Build the Fire Extinguisher model: a cylinder with a gauge, a lever, a pin and a hose to its horn, on a stand with a sign. */
export function buildFireExtinguisher(g: THREE.Group) {
  // a deep red, a step down from the alarm red of warnings, so a center's dozens of them do not read as alarms
  const red = mat(0xb03a31, 0.25);
  const black = mat(0x23262c, 0.5);
  put(g, cyl(0.14, 0.15, 0.03, 24), black, 0, 0.015, 0);
  put(
    g,
    lathe('extinguisher', [
      [0, 0],
      [0.095, 0],
      [0.103, 0.02],
      [0.103, 0.47],
      [0.09, 0.53],
      [0.045, 0.575],
      [0.03, 0.6],
      [0.03, 0.63],
      [0, 0.63],
    ]),
    red,
    0,
    0.03,
    0,
  );
  put(g, torus(0.104, 0.006), mat(0xf4efe2, 0.4), 0, 0.42, 0).rotation.x = Math.PI / 2;
  put(g, cyl(0.1045, 0.1045, 0.16, 28), mat(0xf6f1e4, 0.6), 0, 0.29, 0);
  put(g, bevel(0.06, 0.06, 0.012, 0.004), red, 0, 0.29, 0.1);
  put(g, cyl(0.026, 0.03, 0.05, 14), mat(CHROME, 0.25), 0, 0.68, 0);
  put(g, bevel(0.16, 0.018, 0.034, 0.008), black, 0.055, 0.7, 0);
  put(g, bevel(0.16, 0.016, 0.03, 0.007), black, 0.05, 0.745, 0).rotation.z = 0.2;
  put(g, cyl(0.022, 0.022, 0.014, 16), mat(0xf6f1e4, 0.3), 0, 0.69, 0.036).rotation.x = Math.PI / 2;
  put(g, torus(0.016, 0.004), mat(0xf2c14e, 0.4), -0.045, 0.72, 0);
  const hose = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      [
        [-0.02, 0.68, 0.02],
        [-0.12, 0.66, 0.05],
        [-0.15, 0.5, 0.07],
        [-0.125, 0.32, 0.08],
      ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    ),
    18,
    0.012,
    8,
  );
  put(g, owned(hose), black, 0, 0, 0);
  put(g, cyl(0.014, 0.034, 0.12, 16), black, -0.123, 0.26, 0.08);
}
