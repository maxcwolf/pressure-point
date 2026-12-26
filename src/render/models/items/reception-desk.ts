// The Reception Desk model.

import type * as THREE from 'three';

import { leafBall } from '../../surroundings/foliage';
import {
  bevel,
  cached,
  capsule,
  CHROME,
  cyl,
  DARK,
  joined,
  mat,
  partsOf,
  put,
  rbox,
  soft,
  sph,
  WOOD,
  WOOD_DARK,
} from '../parts';
import { BRASS, lathe, TEAL } from './craft';

/** The most slips the spike holds, one for each complaint still waiting for an answer. */
export const SLIPS = 5;

/** Build the Reception Desk model: a bowed counter with fluted panels, a stone top, brass at its foot and the center's sign, lit. */
export function buildReceptionDesk(g: THREE.Group) {
  put(g, rbox(2.76, 0.8, 0.6, 0.12), mat(0xf4ead8, 0.55), 0, 0.43, -0.01);
  put(g, rbox(2.72, 0.06, 0.62, 0.02), mat(BRASS, 0.35), 0, 0.05, 0);
  // fluted wood either side of the sign
  const flute = cached('desk-flutes', () => {
    const one = capsule(0.032, 0.52);
    return joined(
      'desk-flutes-row',
      Array.from({ length: 11 }, (_, i) => [one, (i - 5) * 0.066, 0, 0] as const),
    );
  });
  for (const x of [-0.94, 0.94]) put(g, flute, mat(WOOD, 0.45), x, 0.45, 0.29);
  put(g, rbox(1.02, 0.56, 0.06, 0.03), mat(TEAL, 0.45), 0, 0.45, 0.29);
  const gold = mat(0xf2c14e, 0.3);
  put(g, cyl(0.2, 0.2, 0.05, 32), gold, 0, 0.47, 0.32).rotation.x = Math.PI / 2;
  // the logo: a lotus of three petals on the gold
  for (const a of [-0.65, 0, 0.65]) {
    const petal = put(g, sph(0.075, 14), mat(0xfff6e2, 0.4), Math.sin(a) * 0.07, 0.46 + Math.cos(a) * 0.035, 0.348);
    petal.scale.set(0.5, 1.15, 0.22);
    petal.rotation.z = -a;
  }
  // a line of light under the counter's lip
  put(g, bevel(2.5, 0.025, 0.02, 0.008), mat(0xffd9a0, 0.4, 1.7), 0, 0.815, 0.315).castShadow = false;
  put(g, rbox(2.94, 0.07, 0.82, 0.032), mat(0xe9e2d6, 0.22), 0, 0.885, 0);
  put(g, bevel(2.94, 0.03, 0.84, 0.014), mat(WOOD_DARK, 0.4), 0, 0.845, 0);
  // where the receptionist stands: a screen, a keyboard, a cup; and for the guests a bell, a lamp and flowers
  const screen = put(g, bevel(0.42, 0.27, 0.035, 0.016), mat(0xe6e9ee, 0.35), 0.12, 1.13, -0.14);
  screen.rotation.y = 0.25;
  put(g, cyl(0.02, 0.025, 0.12, 12), mat(CHROME, 0.3), 0.12, 0.98, -0.15);
  put(g, cyl(0.08, 0.09, 0.015, 20), mat(CHROME, 0.3), 0.12, 0.928, -0.15);
  put(g, bevel(0.34, 0.02, 0.12, 0.008), mat(0xdfe3e8, 0.5), -0.02, 0.93, -0.32);
  put(g, cyl(0.035, 0.03, 0.08, 16), mat(0xe76f51, 0.35), 0.42, 0.96, -0.26);
  put(g, sph(0.065, 18), gold, 0.62, 0.94, 0.2).scale.y = 0.75;
  put(g, cyl(0.08, 0.085, 0.015, 20), mat(DARK, 0.4), 0.62, 0.925, 0.2);
  put(g, sph(0.012, 8), gold, 0.62, 0.995, 0.2);
  // a little shaded lamp at the end
  put(g, cyl(0.07, 0.08, 0.02, 20), mat(BRASS, 0.3), -0.72, 0.93, -0.05);
  put(g, cyl(0.012, 0.012, 0.22, 10), mat(BRASS, 0.3), -0.72, 1.04, -0.05);
  put(g, cyl(0.07, 0.13, 0.13, 24), mat(0xffe2b0, 0.6, 1.15), -0.72, 1.18, -0.05).castShadow = false;
  // flowers in a glazed vase
  put(
    g,
    lathe(
      'desk-vase',
      [
        [0, 0],
        [0.05, 0],
        [0.09, 0.06],
        [0.06, 0.14],
        [0.045, 0.17],
        [0.06, 0.19],
      ],
      20,
    ),
    mat(0x3f8fa5, 0.25),
    1.15,
    0.92,
    0,
  );
  put(g, leafBall(2, 30, 0.8, 0.5), mat(0x5fae5a, 0.6), 1.15, 1.2, 0).scale.setScalar(0.12);
  for (const [i, x, y, z] of [
    [0, -0.08, 0.1, 0.05],
    [1, 0.08, 0.12, 0.03],
    [2, 0.0, 0.17, -0.03],
    [3, 0.02, 0.08, 0.1],
    [4, -0.05, 0.14, -0.08],
  ] as const)
    put(g, sph(0.042, 12), mat(i % 2 ? 0xf6a5b8 : 0xfbe3a0, 0.7), 1.15 + x, 1.17 + y, z).scale.y = 0.75;
  // the spike, a steel pin on a round foot, at the end of the desk away from the flowers; the slips go on it from the
  // bottom up, each turned a little from the last, so a fat stack reads as a bad week
  put(
    g,
    joined('complaint spike', [
      [cyl(0.06, 0.07, 0.025, 16), 0, 0.0125, 0],
      [cyl(0.007, 0.009, 0.32, 8), 0, 0.185, 0],
    ]),
    mat(CHROME, 0.3),
    -1.15,
    0.92,
    0.1,
  ).castShadow = false;
  partsOf(g).slips = Array.from({ length: SLIPS }, (_, i) => {
    const slip = put(g, soft(0.28, 0.008, 0.2), mat(0xff7aa8, 0.85), -1.15, 0.95 + i * 0.04, 0.1);
    slip.rotation.set(0.12 * (i % 2 ? 1 : -1), 0.5 + i * 0.7, 0.08 * (i % 3 ? 1 : -1));
    slip.castShadow = false;
    return slip;
  });
}
