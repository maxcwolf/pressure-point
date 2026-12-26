// The Granola Dispenser model.

import * as THREE from 'three';

import { owned } from '../../disposal';
import { bevel, CHROME, CREAM, cyl, DARK, mat, partsOf, put, rbox, sph } from '../parts';
import { TEAL } from './craft';

/** Build the Granola Dispenser model: a cabinet with a lit header, spirals of snacks behind glass, a keypad, a coin slot and a hatch. */
export function buildSnackMachine(g: THREE.Group) {
  const body = mat(0xd5803a, 0.28);
  put(g, bevel(0.8, 0.07, 0.6, 0.015), mat(DARK, 0.6), 0, 0.035, -0.1);
  put(g, rbox(0.88, 1.52, 0.68, 0.045), body, 0, 0.83, -0.1);
  put(g, rbox(0.8, 0.19, 0.05, 0.02), mat(0xfff0cf, 0.4, 0.7), 0, 1.47, 0.235);
  for (const [i, c] of [0xe5484d, TEAL, 0xe9c46a].entries())
    put(g, sph(0.045, 14), mat(c, 0.3), -0.2 + i * 0.2, 1.47, 0.262).scale.z = 0.35;
  // each dispenser lights its own window, so it can flicker as it wears and go dark when it breaks
  const lamp = owned(
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, roughness: 0.4, emissive: 0xfff3c4, emissiveIntensity: 0.35 }),
  );
  put(g, bevel(0.6, 0.86, 0.03, 0.01), lamp, -0.09, 0.92, 0.232);
  partsOf(g).lamp = lamp;
  for (const s of [-1, 1]) {
    put(g, bevel(0.03, 0.92, 0.06, 0.012), mat(CHROME, 0.25), -0.09 + s * 0.31, 0.92, 0.25);
    put(g, bevel(0.65, 0.03, 0.06, 0.012), mat(CHROME, 0.25), -0.09, 0.92 + s * 0.45, 0.25);
  }
  const wraps = [0xe5484d, 0x3f9c94, 0xe9c46a, 0x7a4f9a, 0xf08a4b];
  for (let r = 0; r < 4; r++) {
    put(g, bevel(0.58, 0.014, 0.05, 0.005), mat(CHROME, 0.3), -0.09, 0.555 + r * 0.21, 0.262);
    for (let c = 0; c < 4; c++) {
      const [x, y] = [-0.3 + c * 0.14, 0.632 + r * 0.21];
      const color = wraps[(r * 2 + c) % wraps.length] ?? CREAM;
      if (r % 2) put(g, cyl(0.036, 0.036, 0.12, 16), mat(color, 0.2), x, y, 0.262);
      else put(g, bevel(0.1, 0.135, 0.036, 0.014), mat(color, 0.3), x, y, 0.262).rotation.z = (c % 2 ? 1 : -1) * 0.04;
      put(g, bevel(0.066, 0.034, r % 2 ? 0.08 : 0.04, 0.004), mat(0xfbf6ea, 0.5), x, y + 0.012, 0.263);
    }
  }
  put(g, bevel(0.14, 0.3, 0.03, 0.012), mat(0x2f343c, 0.4), 0.335, 1.0, 0.245);
  put(g, bevel(0.1, 0.045, 0.006, 0.002), mat(0x9fe3d2, 0.3, 0.8), 0.335, 1.11, 0.262);
  for (let i = 0; i < 9; i++)
    put(
      g,
      bevel(0.024, 0.024, 0.012, 0.004),
      mat(0xe8e4da, 0.5),
      0.303 + (i % 3) * 0.032,
      1.05 - Math.floor(i / 3) * 0.034,
      0.262,
    );
  put(g, bevel(0.012, 0.05, 0.012, 0.003), mat(CHROME, 0.2), 0.335, 0.9, 0.262);
  put(g, bevel(0.62, 0.17, 0.04, 0.016), mat(0x23272e, 0.5), -0.09, 0.32, 0.235);
  put(g, bevel(0.56, 0.12, 0.02, 0.008), mat(0x454c56, 0.3), -0.09, 0.32, 0.258).rotation.x = -0.12;
}
