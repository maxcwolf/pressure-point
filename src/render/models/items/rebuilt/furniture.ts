// The furniture a showcase draws with more to it: the things a center has most of, and so the ones seen most. Each
// stands on the same tiles at the same height with its moving parts in the same places as the game's own model of it,
// so whoever sits, lies or works at it meets it where they always did. Anything not here is drawn as the game has it.

import * as THREE from 'three';

import type { ItemType } from '../../../../core/data';
import { owned } from '../../../disposal';
import { broadLeaves, fronds, leafBall, swordTuft } from '../../../surroundings/foliage';
import { linensMaterial } from '../../linens';
import {
  cached,
  capsule,
  CHROME,
  CREAM,
  cyl,
  DARK,
  joined,
  mat,
  partsOf,
  put,
  rbox,
  soft,
  sph,
  torus,
  WHITE,
  WOOD,
  WOOD_DARK,
} from '../../parts';
import { idle, idleOwn } from '../idle';
import { SLIPS } from '../reception-desk';

export const BRASS = 0xc79a4c;
export const TEAL = 0x2fa8a0;

/** A shape turned on a lathe from its outline, foot to rim, as (across, up) pairs. */
export const lathe = (key: string, outline: readonly (readonly [number, number])[], seg = 28) =>
  cached(`lathe|${key}`, () => {
    const smooth = new THREE.SplineCurve(outline.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(
      outline.length * 5,
    );
    return new THREE.LatheGeometry(
      smooth.map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)),
      seg,
    );
  });

/** The pots plants stand in, one for each kind of plant. */
function pot(g: THREE.Group, kind: number) {
  const soil = mat(0x4d3727, 0.95);
  if (kind === 0) {
    put(
      g,
      lathe('pot-terracotta', [
        [0.0, 0],
        [0.17, 0],
        [0.19, 0.03],
        [0.24, 0.27],
        [0.24, 0.29],
        [0.28, 0.3],
        [0.285, 0.37],
        [0.26, 0.385],
        [0.24, 0.36],
      ]),
      mat(0xc8704a, 0.7),
    );
    put(g, cyl(0.25, 0.22, 0.03, 24), mat(0xb5623f, 0.7), 0, 0.015, 0);
  } else if (kind === 1) {
    put(
      g,
      lathe('pot-round', [
        [0.0, 0.03],
        [0.14, 0.03],
        [0.25, 0.12],
        [0.27, 0.24],
        [0.23, 0.36],
        [0.215, 0.375],
        [0.2, 0.35],
      ]),
      mat(0xf2ece0, 0.32),
    );
    for (const a of [0.5, 2.6, 4.7])
      put(g, capsule(0.02, 0.05), mat(WOOD, 0.5), Math.cos(a) * 0.13, 0.03, Math.sin(a) * 0.13);
  } else if (kind === 2) {
    put(
      g,
      lathe('pot-tall', [
        [0.0, 0],
        [0.16, 0],
        [0.17, 0.02],
        [0.245, 0.35],
        [0.25, 0.375],
        [0.225, 0.38],
        [0.215, 0.34],
      ]),
      mat(0x2d7f86, 0.28),
    );
    put(g, torus(0.205, 0.012), mat(BRASS, 0.35), 0, 0.17, 0).rotation.x = Math.PI / 2;
  } else {
    // a woven basket: rings of cane, one over another
    for (let i = 0; i < 6; i++)
      put(
        g,
        torus(0.2 + 0.03 * Math.sin((i / 5) * Math.PI), 0.034),
        mat(i % 2 ? 0xc99c62 : 0xb98a52, 0.85),
        0,
        0.035 + i * 0.062,
        0,
      ).rotation.x = Math.PI / 2;
    put(g, cyl(0.2, 0.18, 0.33, 20), mat(0xa87a46, 0.9), 0, 0.18, 0);
  }
  put(g, cyl(0.215, 0.2, 0.03, 20), soil, 0, 0.345, 0).castShadow = false;
}

/** A potted plant: bushy, spiky, broad leaved or a little palm, each in a pot of its own. */
function plant(g: THREE.Group, kind: number) {
  pot(g, kind);
  const leaf = idleOwn(owned(new THREE.MeshStandardMaterial({ color: 0x57a85a, roughness: 0.55 })), {
    kind: 'stir',
    from: 0.4,
    to: 1.2,
    by: 0.03,
    pace: 1.3,
  });
  partsOf(g).leaf = leaf;
  if (kind === 0) {
    put(g, cyl(0.03, 0.04, 0.3, 10), mat(0x6b4f33), 0, 0.46, 0);
    for (const [i, x, y, z, r] of [
      [0, 0, 0.86, 0, 0.25],
      [1, 0.16, 0.66, 0.06, 0.2],
      [2, -0.16, 0.68, -0.04, 0.2],
      [3, 0.0, 0.64, 0.15, 0.18],
    ] as const)
      put(g, leafBall(i, 54, 0.62, 0.42), leaf, x, y, z).scale.setScalar(r);
  } else if (kind === 1) put(g, broadLeaves(), leaf, 0, 0.34, 0).scale.setScalar(0.95);
  else if (kind === 2) put(g, swordTuft(), leaf, 0, 0.34, 0).scale.setScalar(0.92);
  else put(g, fronds(9, 0.78, 0.22, 1.35, 5), leaf, 0, 0.33, 0);
}

/** A slatted bench on curled iron legs, with cushions. */
function bench(g: THREE.Group, kind: number) {
  const iron = mat(0x2f343d, 0.42);
  for (const [i, z] of [-0.15, -0.035, 0.08, 0.17].entries())
    put(g, rbox(1.9, 0.045, i === 3 ? 0.05 : 0.095, 0.018), mat(WOOD, 0.5), 0, i === 3 ? 0.37 : 0.385, z);
  for (const [y, z] of [
    [0.56, -0.195],
    [0.68, -0.215],
    [0.8, -0.235],
  ] as const)
    put(g, rbox(1.9, 0.085, 0.04, 0.018), mat(WOOD, 0.5), 0, y, z).rotation.x = -0.16;
  for (const x of [-0.82, 0.82]) {
    put(g, rbox(0.055, 0.045, 0.42, 0.018), iron, x, 0.345, -0.01);
    put(g, capsule(0.028, 0.28), iron, x, 0.18, 0.15).rotation.x = 0.12;
    put(g, capsule(0.028, 0.3), iron, x, 0.18, -0.17).rotation.x = -0.12;
    put(g, capsule(0.024, 0.5), iron, x, 0.6, -0.245).rotation.x = -0.16;
    put(g, capsule(0.024, 0.32), iron, x, 0.56, -0.04).rotation.x = Math.PI / 2;
    put(g, capsule(0.022, 0.15), iron, x, 0.46, 0.12);
    put(g, sph(0.034, 12), iron, x, 0.565, 0.14);
  }
  const cloth = [0x2f9c95, 0xe08a4f, 0xd9b24a, 0x7f6bb3][kind % 4] ?? TEAL;
  const pillow = put(g, rbox(0.34, 0.28, 0.12, 0.055), mat(cloth, 0.9), kind % 2 ? 0.7 : -0.7, 0.55, -0.12);
  pillow.rotation.set(-0.3, kind % 2 ? -0.25 : 0.25, 0.06);
}

/** The front desk: a bowed counter with fluted panels, a stone top, brass at its foot and the center's sign, lit. */
function receptionDesk(g: THREE.Group) {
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
  put(g, rbox(2.5, 0.025, 0.02, 0.008), mat(0xffd9a0, 0.4, 1.7), 0, 0.815, 0.315).castShadow = false;
  put(g, rbox(2.94, 0.07, 0.82, 0.032), mat(0xe9e2d6, 0.22), 0, 0.885, 0);
  put(g, rbox(2.94, 0.03, 0.84, 0.014), mat(WOOD_DARK, 0.4), 0, 0.845, 0);
  // where the receptionist stands: a screen, a keyboard, a cup; and for the guests a bell, a lamp and flowers
  const screen = put(g, rbox(0.42, 0.27, 0.035, 0.016), mat(0xe6e9ee, 0.35), 0.12, 1.13, -0.14);
  screen.rotation.y = 0.25;
  put(g, cyl(0.02, 0.025, 0.12, 12), mat(CHROME, 0.3), 0.12, 0.98, -0.15);
  put(g, cyl(0.08, 0.09, 0.015, 20), mat(CHROME, 0.3), 0.12, 0.928, -0.15);
  put(g, rbox(0.34, 0.02, 0.12, 0.008), mat(0xdfe3e8, 0.5), -0.02, 0.93, -0.32);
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
  // the spike of complaint slips, as the game's own desk has it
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

/** Turned legs, a slatted shelf with folded towels and a deep quilted top. */
export function treatmentTable(g: THREE.Group, cloth: number, frame: number) {
  const leg = lathe(
    'table-leg',
    [
      [0, 0],
      [0.035, 0],
      [0.03, 0.05],
      [0.045, 0.12],
      [0.03, 0.2],
      [0.05, 0.34],
      [0.035, 0.42],
      [0.05, 0.5],
    ],
    14,
  );
  for (const x of [-0.31, 0.31]) for (const z of [-0.56, 0.76]) put(g, leg, mat(frame, 0.42), x, 0, z);
  put(g, rbox(0.8, 0.075, 1.62, 0.03), mat(frame, 0.42), 0, 0.495, 0.1);
  for (let i = 0; i < 6; i++) put(g, rbox(0.62, 0.025, 0.14, 0.01), mat(WOOD, 0.5), 0, 0.17, -0.42 + i * 0.21);
  for (const [z, c] of [
    [0.36, 0xf6efe2],
    [-0.12, cloth],
  ] as const) {
    put(g, rbox(0.42, 0.075, 0.3, 0.035), mat(c, 0.92), 0, 0.225, z);
    put(g, rbox(0.4, 0.07, 0.28, 0.033), mat(0xfbf6ec, 0.92), 0, 0.295, z);
  }
  put(g, rbox(0.77, 0.13, 1.58, 0.062), mat(CREAM, 0.72), 0, 0.585, 0.1);
  // piping round the top, and a rolled bolster at the foot
  put(g, rbox(0.785, 0.02, 1.595, 0.01), mat(frame, 0.5), 0, 0.6, 0.1);
}

/** The massage table. */
function massageTable(g: THREE.Group) {
  treatmentTable(g, 0xb9a1e0, WOOD_DARK);
  const linens = linensMaterial(0xb9a1e0);
  put(g, rbox(0.8, 0.035, 0.62, 0.016), linens, 0, 0.652, 0.5);
  put(g, rbox(0.79, 0.02, 0.12, 0.009), mat(0xfbf6ec, 0.92), 0, 0.672, 0.21);
  for (const x of [-0.397, 0.397]) put(g, rbox(0.018, 0.16, 0.6, 0.008), linens, x, 0.575, 0.5);
  const cradle = put(g, torus(0.13, 0.058), mat(CREAM, 0.72), 0, 0.59, -0.8);
  cradle.rotation.x = Math.PI / 2;
  put(g, capsule(0.018, 0.12), mat(CHROME, 0.3), 0, 0.53, -0.68).rotation.x = Math.PI / 2;
  const stones = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const stone = put(stones, sph(0.075, 14), mat(0x2f3136, 0.35), i % 2 ? 0.03 : -0.03, 0.95, -0.2 + i * 0.15);
    stone.scale.y = 0.5;
  }
  stones.visible = false;
  g.add(stones);
  partsOf(g).session = { stone: stones };
  partsOf(g).linens = linens;
}

/** A deep sofa with rolled arms, turned feet, a throw and cushions. */
function sofa(g: THREE.Group) {
  const body = mat(0xc4604d, 0.88);
  const seat = mat(0xd97f68, 0.88);
  for (const x of [-0.82, 0.82])
    for (const z of [-0.34, 0.14]) put(g, cyl(0.035, 0.022, 0.1, 12), mat(WOOD_DARK, 0.4), x, 0.05, z);
  put(g, rbox(1.88, 0.24, 0.62, 0.07), body, 0, 0.21, -0.11);
  put(g, rbox(1.84, 0.56, 0.22, 0.1), body, 0, 0.56, -0.32);
  for (const x of [-0.86, 0.86]) {
    put(g, rbox(0.2, 0.3, 0.62, 0.07), body, x, 0.38, -0.11);
    put(g, capsule(0.105, 0.4), body, x, 0.54, -0.11).rotation.x = Math.PI / 2;
  }
  for (const x of [-0.375, 0.375]) {
    put(g, rbox(0.73, 0.13, 0.42, 0.055), seat, x, 0.375, -0.01);
    put(g, rbox(0.7, 0.36, 0.13, 0.06), seat, x, 0.6, -0.2).rotation.x = -0.14;
  }
  const a = put(g, rbox(0.3, 0.27, 0.12, 0.055), mat(0xf2c14e, 0.9), -0.58, 0.56, -0.08);
  a.rotation.set(-0.35, 0.3, 0.12);
  const b = put(g, rbox(0.28, 0.25, 0.12, 0.055), mat(0x3f9c94, 0.9), 0.6, 0.55, -0.09);
  b.rotation.set(-0.35, -0.3, -0.1);
  // a throw over one arm
  put(g, rbox(0.25, 0.02, 0.34, 0.01), mat(0xf4ead8, 0.95), 0.86, 0.652, -0.08);
  put(g, rbox(0.02, 0.2, 0.34, 0.009), mat(0xf4ead8, 0.95), 0.972, 0.55, -0.08);
}

/** A tea counter: paneled doors, a stone top, a copper urn that shines, cups on a tray and jars of leaves. */
function teaStation(g: THREE.Group) {
  put(g, rbox(0.86, 0.72, 0.6, 0.035), mat(0x2f6b52, 0.5), 0, 0.42, 0);
  put(g, rbox(0.82, 0.08, 0.56, 0.02), mat(0x23503d, 0.6), 0, 0.04, 0);
  for (const x of [-0.2, 0.2]) {
    put(g, rbox(0.36, 0.54, 0.03, 0.014), mat(0x3b8064, 0.5), x, 0.42, 0.3);
    put(g, rbox(0.26, 0.42, 0.02, 0.01), mat(0x2f6b52, 0.5), x, 0.42, 0.318);
    put(g, sph(0.02, 12), mat(BRASS, 0.3), x - Math.sign(x) * 0.13, 0.46, 0.335);
  }
  put(g, rbox(0.94, 0.055, 0.68, 0.025), mat(0xefe8dc, 0.24), 0, 0.805, 0);
  const copper = mat(0xc9733e, 0.26);
  put(
    g,
    lathe('tea-urn', [
      [0, 0],
      [0.1, 0],
      [0.11, 0.02],
      [0.08, 0.05],
      [0.13, 0.1],
      [0.15, 0.2],
      [0.12, 0.3],
      [0.09, 0.32],
      [0.1, 0.335],
      [0.05, 0.38],
      [0.02, 0.4],
      [0.0, 0.42],
    ]),
    copper,
    -0.22,
    0.83,
    -0.08,
  );
  put(g, sph(0.022, 12), mat(DARK, 0.4), -0.22, 1.26, -0.08);
  put(g, capsule(0.013, 0.07), mat(BRASS, 0.3), -0.22, 0.92, 0.07).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) put(g, torus(0.045, 0.012), mat(BRASS, 0.3), -0.22 + s * 0.16, 1.04, -0.08);
  put(g, rbox(0.38, 0.02, 0.26, 0.009), mat(WOOD_DARK, 0.45), 0.2, 0.842, 0.12);
  for (let i = 0; i < 6; i++)
    put(g, cyl(0.036, 0.026, 0.055, 14), mat(WHITE, 0.3), 0.08 + (i % 3) * 0.12, 0.88, 0.07 + Math.floor(i / 3) * 0.11);
  for (const [i, c] of [0x8ab17d, 0xe9c46a, 0xe08a4f].entries()) {
    put(g, cyl(0.05, 0.05, 0.12, 16), mat(c, 0.35), 0.06 + i * 0.13, 0.89, -0.2);
    put(g, cyl(0.053, 0.053, 0.025, 16), mat(WOOD, 0.5), 0.06 + i * 0.13, 0.962, -0.2);
  }
  // set back on its tile, as the game's own is, to leave room for whoever is pouring
  for (const part of g.children) part.position.z -= 0.12;
}

/** A water cooler with a clear blue bottle that catches the light, ribbed, over a brushed cabinet. */
function waterCooler(g: THREE.Group) {
  put(g, rbox(0.42, 0.84, 0.4, 0.05), mat(0xf5f3ee, 0.3), 0, 0.43, -0.1);
  put(g, rbox(0.34, 0.24, 0.05, 0.02), mat(0x394049, 0.4), 0, 0.62, 0.09);
  put(g, rbox(0.3, 0.02, 0.13, 0.008), mat(CHROME, 0.25), 0, 0.5, 0.14);
  for (const [x, c] of [
    [-0.075, 0x3f97e0],
    [0.075, 0xe5484d],
  ] as const)
    put(g, rbox(0.05, 0.06, 0.07, 0.015), mat(c, 0.3), x, 0.67, 0.13);
  const water = mat(0x6cc0ee, 0.08, 0.22);
  put(
    g,
    lathe('cooler-bottle', [
      [0.05, 0],
      [0.055, 0.05],
      [0.17, 0.1],
      [0.175, 0.17],
      [0.162, 0.2],
      [0.175, 0.23],
      [0.175, 0.32],
      [0.162, 0.35],
      [0.175, 0.38],
      [0.17, 0.46],
      [0.1, 0.5],
      [0.0, 0.5],
    ]),
    water,
    0,
    0.84,
    -0.1,
  );
  put(g, cyl(0.04, 0.034, 0.3, 14), mat(WHITE, 0.4), 0.26, 0.62, -0.06);
}

/** A pedal bin in brushed steel. */
function bin(g: THREE.Group) {
  put(g, cyl(0.2, 0.18, 0.46, 28), mat(0x9aa7b4, 0.28), 0, 0.25, 0);
  put(g, cyl(0.205, 0.205, 0.03, 28), mat(0x2c323a, 0.5), 0, 0.02, 0);
  put(g, torus(0.2, 0.016), mat(0x2c323a, 0.4), 0, 0.485, 0).rotation.x = Math.PI / 2;
  put(g, cyl(0.185, 0.2, 0.03, 28), mat(0xb4bfca, 0.25), 0, 0.5, 0);
  put(g, sph(0.19, 24), mat(0xb4bfca, 0.25), 0, 0.5, 0).scale.y = 0.24;
  put(g, rbox(0.09, 0.02, 0.09, 0.008), mat(0x2c323a, 0.5), 0, 0.03, 0.22);
}

/** A lump of rose salt, lit from inside, on a turned base. */
function saltLamp(g: THREE.Group) {
  put(
    g,
    lathe('salt-base', [
      [0, 0],
      [0.2, 0],
      [0.215, 0.03],
      [0.17, 0.055],
      [0.2, 0.085],
      [0.18, 0.1],
      [0.0, 0.1],
    ]),
    mat(WOOD_DARK, 0.4),
  );
  const crystal = cached('salt-crystal', () => {
    const rock = new THREE.IcosahedronGeometry(0.24, 2).toNonIndexed();
    const p = rock.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + 0.13 * Math.sin(v.x * 21 + 1) * Math.sin(v.y * 17) + 0.08 * Math.sin(v.z * 31 + v.x * 13);
      v.multiplyScalar(k);
      p.setXYZ(i, v.x * 0.84, v.y * 1.3 * (v.y > 0 ? 1.06 : 0.92), v.z * 0.84);
    }
    rock.computeVertexNormals();
    return rock;
  });
  // deep orange, so its light is orange however bright it burns
  const salt = put(g, crystal, idle(mat(0xee4606, 0.45, 0.85), { kind: 'breathe', by: 0.35, pace: 0.9 }), 0, 0.36, 0);
  salt.castShadow = false;
}

/** A clipped box ball over two smaller, in a stone urn. */
function topiary(g: THREE.Group) {
  put(
    g,
    lathe('urn', [
      [0, 0],
      [0.24, 0],
      [0.24, 0.04],
      [0.14, 0.09],
      [0.15, 0.13],
      [0.27, 0.26],
      [0.29, 0.36],
      [0.25, 0.37],
      [0.0, 0.35],
    ]),
    mat(0xd9d2c5, 0.7),
  );
  put(g, cyl(0.028, 0.034, 0.7, 10), mat(0x6b4f33, 0.8), 0, 0.68, 0);
  const leaf = idle(mat(0x3f8547, 0.7), { kind: 'stir', from: 0.4, to: 1.2, by: 0.02, pace: 0.9 });
  for (const [i, y, r] of [
    [0, 0.56, 0.22],
    [1, 0.88, 0.17],
    [2, 1.1, 0.12],
  ] as const)
    put(g, leafBall(i, 90, 0.36, 0.26), leaf, 0, y, 0).scale.setScalar(r);
}

/** What a showcase builds its own way, given which of a few looks this one has. */
export const FURNITURE: Partial<Record<ItemType, { looks: number; build: (g: THREE.Group, look: number) => void }>> = {
  plant: { looks: 4, build: plant },
  bench: { looks: 4, build: bench },
  reception_desk: { looks: 1, build: receptionDesk },
  massage_table: { looks: 1, build: massageTable },
  sofa: { looks: 1, build: sofa },
  tea_station: { looks: 1, build: teaStation },
  water_cooler: { looks: 1, build: waterCooler },
  bin: { looks: 1, build: bin },
  salt_lamp: { looks: 1, build: saltLamp },
  topiary: { looks: 1, build: topiary },
};
