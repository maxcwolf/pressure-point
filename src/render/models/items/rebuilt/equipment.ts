// The equipment a showcase draws with more to it: what stands in the treatment rooms, the consulting room, the staffroom,
// the restroom and the shop. As in furniture.ts, each piece keeps its tiles, its heights and the places its moving parts
// have in the game's own model, so everyone who uses it still meets it where they did; only its making is finer, with
// turned legs, drawer fronts, piping, spouts, labels and hinges where there were plain boxes.

import * as THREE from 'three';

import { owned } from '../../../disposal';
import { leafBall } from '../../../surroundings/foliage';
import { linensMaterial } from '../../linens';
import {
  capsule,
  CHROME,
  CREAM,
  cyl,
  DARK,
  GLASS,
  joined,
  LACQUER,
  mat,
  partsOf,
  put,
  rbox,
  sph,
  torus,
  WHITE,
  WOOD,
  WOOD_DARK,
} from '../../parts';
import { idle } from '../idle';
import { BRASS, lathe, TEAL, treatmentTable } from './furniture';

type G = THREE.Group;
const CORNERS = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

/** A turned bottle: a shouldered body, a neck and a stopper, with a paper label round it. */
function bottle(g: G, x: number, y: number, z: number, color: number, size = 1, cork: number = WOOD) {
  const b = put(
    g,
    lathe('bottle', [
      [0, 0],
      [0.045, 0],
      [0.052, 0.012],
      [0.052, 0.12],
      [0.044, 0.145],
      [0.019, 0.168],
      [0.018, 0.2],
      [0, 0.2],
    ]),
    mat(color, 0.16),
    x,
    y,
    z,
  );
  b.scale.setScalar(size);
  put(g, cyl(0.0535, 0.0535, 0.055, 20), mat(0xf7f0df, 0.8), x, y + 0.066 * size, z).scale.setScalar(size);
  put(g, cyl(0.02, 0.017, 0.036, 12), mat(cork, 0.6), x, y + 0.212 * size, z).scale.setScalar(size);
}

/** A towel folded in three, its folds showing at the front. */
function towels(g: G, x: number, y: number, z: number, w: number, d: number, colors: readonly number[]) {
  colors.forEach((c, i) => {
    put(g, rbox(w, 0.042, d, 0.02), mat(c, 0.92), x, y + 0.022 + i * 0.05, z);
    put(g, rbox(w - 0.012, 0.016, d - 0.004, 0.008), mat(c, 0.92), x, y + 0.047 + i * 0.05, z + 0.008);
  });
}

/** A towel rolled up, its spiral showing at the end that faces out. */
function roll(g: G, x: number, y: number, z: number, r: number, long: number, color: number) {
  const m = mat(color, 0.92);
  put(g, cyl(r, r, long, 20), m, x, y, z).rotation.x = Math.PI / 2;
  for (const k of [0.92, 0.6, 0.28]) put(g, torus(r * k, r * 0.13), m, x, y, z + long / 2);
}

/** A caster: a wheel in a fork. */
function caster(g: G, x: number, z: number) {
  put(g, cyl(0.045, 0.045, 0.028, 16), mat(DARK, 0.6), x, 0.045, z).rotation.z = Math.PI / 2;
  put(g, cyl(0.02, 0.02, 0.03, 12), mat(CHROME, 0.3), x, 0.045, z).rotation.z = Math.PI / 2;
  put(g, rbox(0.05, 0.03, 0.05, 0.01), mat(CHROME, 0.3), x, 0.098, z);
}

/** A cart on casters: tubular uprights, a push rail, and two trays with a raised lip. */
function cart(g: G, frame: THREE.Material, tray: THREE.Material, top: number) {
  for (const [sx, sz] of CORNERS) {
    caster(g, sx * 0.27, sz * 0.19);
    put(g, cyl(0.019, 0.019, top - 0.02, 12), frame, sx * 0.27, 0.1 + (top - 0.02) / 2, sz * 0.19);
    put(g, sph(0.026, 12), frame, sx * 0.27, top + 0.09, sz * 0.19);
  }
  for (const y of [0.3, top]) {
    put(g, rbox(0.62, 0.028, 0.46, 0.012), tray, 0, y, 0);
    for (const s of [-1, 1]) {
      put(g, rbox(0.62, 0.05, 0.016, 0.007), tray, 0, y + 0.03, s * 0.222);
      put(g, rbox(0.016, 0.05, 0.44, 0.007), tray, s * 0.302, y + 0.03, 0);
    }
  }
  for (const s of [-1, 1]) put(g, capsule(0.015, 0.09), frame, 0.33, top + 0.09, s * 0.16).rotation.z = Math.PI / 2;
  put(g, capsule(0.019, 0.32), mat(WOOD, 0.45), 0.375, top + 0.09, 0).rotation.x = Math.PI / 2;
}

/** The Oil Cart: brass and glass on a tiled tray, towels rolled below. */
function oilTrolley(g: G) {
  cart(g, mat(BRASS, 0.3), mat(0xf4eee2, 0.35), 0.74);
  [0xc98a3a, 0x6f9e6b, 0xd99ab0, 0x86b0cf].forEach((c, i) =>
    bottle(g, -0.22 + i * 0.13, 0.755, -0.09 + (i % 2) * 0.05, c, i % 2 ? 0.95 : 1.15),
  );
  put(g, cyl(0.05, 0.04, 0.05, 18), mat(0xf2ece0, 0.3), 0.18, 0.78, 0.12);
  put(g, cyl(0.045, 0.045, 0.008, 18), mat(0xd9a441, 0.12), 0.18, 0.806, 0.12);
  towels(g, -0.12, 0.755, 0.13, 0.24, 0.13, [WHITE, 0xe8d3b0]);
  for (const [i, c] of [WHITE, 0xf0dcc0, WHITE].entries()) roll(g, -0.17 + i * 0.165, 0.395, 0, 0.074, 0.34, c);
}

/** The Cupping Cart: glass cups in a rack on lacquer and brass, with a lamp to warm them. */
function cuppingCart(g: G) {
  cart(g, mat(LACQUER, 0.3), mat(WOOD_DARK, 0.4), 0.72);
  put(g, rbox(0.46, 0.03, 0.34, 0.012), mat(WHITE, 0.85), -0.04, 0.752, 0);
  for (let i = 0; i < 6; i++) {
    const [x, z] = [-0.18 + (i % 3) * 0.14, -0.08 + Math.floor(i / 3) * 0.16];
    put(g, cyl(0.056, 0.056, 0.012, 20), mat(0xd6e6ea, 0.2), x, 0.772, z);
    put(g, sph(0.062, 18), GLASS, x, 0.803, z).scale.y = 1.05;
    put(g, sph(0.017, 10), mat(0xd6e6ea, 0.15), x, 0.873, z);
  }
  put(g, cyl(0.036, 0.046, 0.07, 16), mat(BRASS, 0.3), 0.23, 0.77, 0.08);
  put(
    g,
    sph(0.018, 10),
    idle(mat(0xffb347, 0.4, 1.6), { kind: 'flicker', by: 0.45, from: 0.8 }),
    0.23,
    0.83,
    0.08,
  ).scale.y = 1.7;
  towels(g, -0.02, 0.32, 0, 0.42, 0.3, [WHITE, 0xb5523e, WHITE]);
}

/** The Stone Warmer: a tiled brazier on turned feet, its copper bowl heaped with stones over the coals. */
function stoneWarmer(g: G) {
  for (const [sx, sz] of CORNERS) put(g, sph(0.05, 14), mat(BRASS, 0.3), sx * 0.27, 0.045, sz * 0.21);
  put(g, rbox(0.7, 0.4, 0.58, 0.04), mat(0x3c414b, 0.5), 0, 0.28, 0);
  // rows of dark glazed tiles round it
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 4; c++) {
      const tile = mat((r + c) % 2 ? 0x4e5560 : 0x5f6672, 0.24);
      put(g, rbox(0.148, 0.148, 0.02, 0.01), tile, -0.24 + c * 0.16, 0.2 + r * 0.16, 0.29);
      if (c < 3)
        for (const s of [-1, 1])
          put(g, rbox(0.02, 0.148, 0.148, 0.01), tile, s * 0.35, 0.2 + r * 0.16, -0.16 + c * 0.16);
    }
  put(g, rbox(0.78, 0.05, 0.66, 0.022), mat(WOOD, 0.45), 0, 0.5, 0);
  put(
    g,
    lathe('warmer-bowl', [
      [0, 0],
      [0.15, 0.01],
      [0.25, 0.09],
      [0.285, 0.2],
      [0.305, 0.225],
      [0.285, 0.24],
      [0.262, 0.21],
      [0.25, 0.19],
    ]),
    mat(0xc67b4e, 0.22),
    0,
    0.535,
    0,
  );
  for (const s of [-1, 1]) put(g, torus(0.055, 0.013), mat(BRASS, 0.25), s * 0.31, 0.68, 0);
  const glow = owned(
    new THREE.MeshStandardMaterial({ color: 0x2b2b30, roughness: 0.5, emissive: 0xff5a1f, emissiveIntensity: 1 }),
  );
  partsOf(g).glow = glow;
  put(g, cyl(0.25, 0.25, 0.02, 24), glow, 0, 0.745, 0);
  for (const [x, z, r, y] of [
    [0, 0, 0.085, 0],
    [0.13, 0.08, 0.075, 0],
    [-0.13, 0.08, 0.078, 0],
    [0.06, -0.14, 0.078, 0],
    [-0.11, -0.1, 0.072, 0],
    [0.16, -0.05, 0.06, 0],
    [0.02, 0.15, 0.06, 0],
    [0.02, 0.02, 0.07, 0.055],
    [-0.06, 0.02, 0.05, 0.06],
  ] as const) {
    const stone = put(g, sph(r, 16), mat(0x33363c, 0.32), x, 0.79 + y, z);
    stone.scale.set(1.12, 0.52, 0.92);
    stone.rotation.y = x * 9 + z * 5;
  }
}

/** The Gong: a carved red frame with curled ends, and a beaten bronze gong on cords. */
function gong(g: G) {
  const wood = mat(LACQUER, 0.32);
  const gold = mat(BRASS, 0.28);
  for (const x of [-0.78, 0.78]) {
    put(g, rbox(0.16, 0.09, 0.62, 0.035), wood, x, 0.045, 0);
    for (const s of [-1, 1]) put(g, sph(0.06, 14), wood, x, 0.07, s * 0.3);
    put(g, cyl(0.045, 0.055, 1.46, 16), wood, x, 0.8, 0);
    for (const y of [0.14, 0.5, 1.4]) put(g, torus(0.052, 0.014), gold, x, y, 0).rotation.x = Math.PI / 2;
    put(g, sph(0.05, 14), gold, x, 1.62, 0);
  }
  put(g, rbox(1.84, 0.1, 0.13, 0.04), wood, 0, 1.53, 0);
  for (const s of [-1, 1]) {
    const curl = put(g, rbox(0.24, 0.08, 0.12, 0.035), wood, s * 0.99, 1.565, 0);
    curl.rotation.z = s * 0.45;
    put(g, sph(0.05, 12), gold, s * 1.09, 1.62, 0);
  }
  put(g, rbox(1.4, 0.05, 0.06, 0.02), wood, 0, 0.2, 0);
  // a bright beaten face inside a dark turned-back rim, with a dark boss in the middle to strike
  const disc = put(
    g,
    lathe(
      'gong-disc',
      [
        [0.53, -0.02],
        [0.52, 0.008],
        [0.4, 0.028],
        [0.2, 0.034],
        [0, 0.03],
      ],
      56,
    ),
    mat(0xe0ac48, 0.3, 0.1),
    0,
    0.86,
    0,
  );
  disc.rotation.x = Math.PI / 2;
  const dark = mat(0x8a6420, 0.3);
  put(g, cyl(0.585, 0.585, 0.012, 48), dark, 0, 0.86, -0.03).rotation.x = Math.PI / 2;
  put(g, torus(0.565, 0.046), dark, 0, 0.86, -0.004);
  for (const r of [0.27, 0.41]) put(g, torus(r, 0.008), mat(0xb98530, 0.3), 0, 0.86, r < 0.3 ? 0.032 : 0.026);
  put(g, sph(0.15, 28), mat(0xa77a2c, 0.28), 0, 0.86, 0.02).scale.z = 0.42;
  for (const x of [-0.3, 0.3]) {
    put(g, cyl(0.013, 0.013, 0.16, 8), mat(0xb8364a, 0.8), x, 1.43, 0);
    put(g, sph(0.026, 10), mat(0xb8364a, 0.8), x, 1.37, 0);
  }
  const beater = put(g, capsule(0.02, 0.56), mat(WOOD, 0.45), 0.66, 0.36, 0.2);
  beater.rotation.z = 0.25;
  put(g, sph(0.09, 18), mat(0xf0e4c8, 0.95), 0.58, 0.66, 0.2).scale.set(1, 0.85, 1);
  put(g, torus(0.05, 0.016), mat(0xb8364a, 0.7), 0.6, 0.585, 0.2).rotation.set(Math.PI / 2, 0.25, 0);
}

/** The Singing Bowls: five beaten bowls, open at the top, each on a tasseled cushion on a fringed cloth. */
function singingBowls(g: G) {
  const cloth = mat(0x2f7480, 0.92);
  put(g, rbox(0.9, 0.024, 0.8, 0.01), cloth, 0, 0.012, 0);
  put(g, rbox(0.78, 0.026, 0.68, 0.01), mat(0xe6b866, 0.92), 0, 0.0135, 0);
  put(g, rbox(0.72, 0.028, 0.62, 0.01), cloth, 0, 0.015, 0);
  for (let i = 0; i < 15; i++)
    for (const s of [-1, 1])
      put(g, capsule(0.009, 0.035), mat(0xe6b866, 0.9), s * 0.468, 0.01, -0.35 + i * 0.05).rotation.z = Math.PI / 2;
  const bowlShape = lathe(
    'singing-bowl',
    [
      [0, 0],
      [0.5, 0.02],
      [0.86, 0.26],
      [0.98, 0.62],
      [1.0, 0.8],
      [0.94, 0.82],
      [0.9, 0.6],
      [0.76, 0.3],
      [0, 0.12],
    ],
    32,
  );
  for (const [x, z, r] of [
    [0, -0.22, 0.17],
    [-0.27, -0.06, 0.13],
    [0.27, -0.06, 0.13],
    [-0.15, 0.16, 0.09],
    [0.15, 0.16, 0.09],
  ] as const) {
    put(g, sph(r * 0.92, 18), mat(0xa8323e, 0.9), x, 0.045, z).scale.y = 0.3;
    put(g, torus(r * 0.86, 0.012), mat(BRASS, 0.5), x, 0.048, z).rotation.x = Math.PI / 2;
    put(g, bowlShape, mat(0xcf9a44, 0.24), x, 0.07, z).scale.setScalar(r);
    put(g, torus(r * 0.965, r * 0.05), mat(0x9a6f24, 0.25), x, 0.07 + r * 0.45, z).rotation.x = Math.PI / 2;
  }
  put(g, capsule(0.018, 0.24), mat(WOOD, 0.45), 0.02, 0.05, 0.34).rotation.z = Math.PI / 2;
  put(g, capsule(0.032, 0.07), mat(0xb0483f, 0.95), 0.15, 0.056, 0.34).rotation.z = Math.PI / 2;
  // the healer's cushion, just past the front of the cloth: tufted, with piping round it
  const seat = mat(0xe8b04a, 0.92);
  put(g, sph(0.24, 24), seat, 0, 0.075, 0.62).scale.y = 0.38;
  put(g, torus(0.236, 0.013), mat(0xb8742c, 0.8), 0, 0.075, 0.62).rotation.x = Math.PI / 2;
  put(g, sph(0.02, 10), mat(0xb8742c, 0.8), 0, 0.163, 0.62);
}

/** The Sound Mat: a tufted futon with piped edges, a bolster, a folded blanket and an eye pillow. */
function soundMat(g: G) {
  put(g, rbox(0.74, 0.03, 1.82, 0.014), mat(WOOD, 0.6), 0, 0.015, 0);
  put(g, rbox(0.7, 0.07, 1.76, 0.034), mat(0x5f9ea8, 0.9), 0, 0.055, 0);
  const cover = owned(new THREE.MeshStandardMaterial({ color: 0xd9ecec, roughness: 0.8, metalness: 0 }));
  for (let i = 0; i < 5; i++) put(g, rbox(0.66, 0.035, 0.332, 0.016), cover, 0, 0.092, -0.68 + i * 0.34);
  partsOf(g).grime = cover;
  for (let i = 0; i < 4; i++)
    for (const x of [-0.2, 0, 0.2]) put(g, sph(0.013, 8), mat(0x3f7f8c, 0.7), x, 0.1, -0.51 + i * 0.34).scale.y = 0.6;
  const bolster = mat(0x3f7f8c, 0.9);
  put(g, cyl(0.08, 0.08, 0.5, 22), bolster, 0, 0.18, 0.45).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    put(g, torus(0.07, 0.013), mat(0xe6b866, 0.7), s * 0.25, 0.18, 0.45).rotation.y = Math.PI / 2;
    put(g, sph(0.018, 10), mat(0xe6b866, 0.7), s * 0.262, 0.18, 0.45);
  }
  towels(g, 0, 0.106, 0.76, 0.58, 0.24, [0xf2e6c8, 0xdca66a]);
  put(g, rbox(0.28, 0.12, 0.16, 0.055), mat(0xf7f0e2, 0.92), 0, 0.15, -0.74);
  put(g, rbox(0.2, 0.03, 0.08, 0.014), mat(0x7a5aa8, 0.8), 0.2, 0.125, -0.56);
}

/** Keep what the game's own model of a table lays on or over a guest, and only that. */
function keepSession(g: G, build: (g: G) => void, linens: THREE.MeshStandardMaterial) {
  const plain = new THREE.Group();
  build(plain);
  const { session } = partsOf(plain);
  for (const o of Object.values(session ?? {})) g.add(o);
  if (session) partsOf(g).session = session;
  partsOf(g).linens = linens;
}

/** The Acupuncture Table: a lacquered frame, a sheet with a turned hem and a face bolster. */
export function acuTable(g: G, plain: (g: G) => void) {
  treatmentTable(g, 0x8fcbb2, LACQUER);
  const linens = linensMaterial(CREAM);
  put(g, rbox(0.76, 0.028, 1.12, 0.013), linens, 0, 0.652, 0.22);
  for (const s of [-1, 1]) put(g, rbox(0.016, 0.15, 1.1, 0.007), linens, s * 0.385, 0.58, 0.22);
  put(g, rbox(0.765, 0.012, 0.05, 0.005), mat(0xb5523e, 0.8), 0, 0.667, -0.28);
  put(g, cyl(0.09, 0.09, 0.52, 22), mat(0xb5523e, 0.9), 0, 0.69, -0.72).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) put(g, torus(0.078, 0.014), mat(BRASS, 0.5), s * 0.26, 0.69, -0.72).rotation.y = Math.PI / 2;
  keepSession(g, plain, linens);
}

/** The Reiki Table: pale oak, a white pad, a golden blanket with a fringe and a pillow in its slip. */
export function reikiTable(g: G, plain: (g: G) => void) {
  treatmentTable(g, 0xf6f1e6, WOOD);
  const linens = linensMaterial(0xd9b24a);
  put(g, rbox(0.8, 0.04, 0.52, 0.018), linens, 0, 0.66, 0.58);
  for (const s of [-1, 1]) put(g, rbox(0.018, 0.17, 0.5, 0.008), linens, s * 0.4, 0.575, 0.58);
  for (const [z, c] of [
    [0.38, 0xf5e6bd],
    [0.44, 0xb98a2e],
  ] as const)
    put(g, rbox(0.806, 0.012, 0.03, 0.005), mat(c, 0.9), 0, 0.68, z);
  for (let i = 0; i < 15; i++) put(g, capsule(0.009, 0.045), mat(0xf5e6bd, 0.9), -0.37 + i * 0.053, 0.62, 0.86);
  put(g, rbox(0.52, 0.14, 0.27, 0.065), mat(CREAM, 0.92), 0, 0.71, -0.7);
  put(g, rbox(0.03, 0.12, 0.25, 0.012), mat(0xd9b24a, 0.8), 0.2, 0.713, -0.7);
  keepSession(g, plain, linens);
}

/** The Reiki Altar: a cabinet with carved doors under a runner, candles in holders, a crystal and flowers. */
function reikiAltar(g: G) {
  const wood = mat(WOOD_DARK, 0.4);
  for (const [sx, sz] of CORNERS) put(g, cyl(0.03, 0.022, 0.1, 12), wood, sx * 0.36, 0.05, -0.16 + sz * 0.18);
  put(g, rbox(0.84, 0.52, 0.46, 0.025), wood, 0, 0.35, -0.16);
  for (const s of [-1, 1]) {
    put(g, rbox(0.37, 0.42, 0.02, 0.01), mat(0x7d4f30, 0.4), s * 0.2, 0.35, 0.072);
    put(g, torus(0.1, 0.012), mat(BRASS, 0.3), s * 0.2, 0.36, 0.084);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      put(
        g,
        sph(0.026, 10),
        mat(BRASS, 0.3),
        s * 0.2 + Math.cos(a) * 0.055,
        0.36 + Math.sin(a) * 0.055,
        0.082,
      ).scale.z = 0.3;
    }
    put(g, sph(0.014, 10), mat(BRASS, 0.3), s * 0.035, 0.35, 0.088);
  }
  put(g, rbox(0.92, 0.035, 0.52, 0.015), mat(WOOD, 0.4), 0, 0.63, -0.16);
  put(g, rbox(0.4, 0.012, 0.535, 0.005), mat(0x7a5aa8, 0.9), 0, 0.652, -0.155);
  put(g, rbox(0.4, 0.14, 0.012, 0.005), mat(0x7a5aa8, 0.9), 0, 0.585, 0.112);
  for (let i = 0; i < 8; i++) put(g, capsule(0.008, 0.03), mat(0xe6b866, 0.8), -0.175 + i * 0.05, 0.505, 0.112);
  for (const [x, h] of [
    [-0.34, 0.2],
    [-0.23, 0.13],
  ] as const) {
    put(g, cyl(0.055, 0.035, 0.03, 18), mat(BRASS, 0.28), x, 0.665, -0.1);
    put(g, cyl(0.034, 0.036, h, 18), mat(CREAM, 0.5), x, 0.68 + h / 2, -0.1);
    put(
      g,
      sph(0.02, 12),
      idle(mat(0xffb347, 0.4, 1.6), { kind: 'flicker', by: 0.45, from: 0.8 }),
      x,
      0.705 + h,
      -0.1,
    ).scale.y = 1.8;
  }
  put(g, cyl(0.06, 0.075, 0.03, 8), wood, 0.03, 0.672, -0.14);
  for (const [dx, dz, h, lean] of [
    [0, 0, 0.24, 0],
    [0.04, 0.02, 0.14, -0.35],
    [-0.04, 0.02, 0.16, 0.3],
    [0.01, -0.03, 0.13, 0.1],
  ] as const) {
    const point = put(g, cyl(0.001, 0.036, h, 6), mat(0xd9c8f5, 0.12, 0.35), 0.03 + dx, 0.685 + h / 2, -0.14 + dz);
    point.rotation.z = lean;
  }
  put(g, rbox(0.21, 0.27, 0.025, 0.01), mat(BRASS, 0.3), 0.28, 0.79, -0.3).rotation.x = -0.12;
  put(g, rbox(0.15, 0.2, 0.012, 0.004), mat(0x9cc2d6, 0.4), 0.28, 0.79, -0.286).rotation.x = -0.12;
  put(g, sph(0.03, 12), mat(0xf2d6b8, 0.6), 0.28, 0.81, -0.28).scale.z = 0.3;
  put(g, cyl(0.028, 0.036, 0.09, 14), mat(TEAL, 0.25), 0.37, 0.69, -0.02);
  for (const [dx, dz, c] of [
    [0, 0, 0xf6a6bb],
    [0.03, 0.02, 0xfff1d0],
    [-0.03, 0.015, 0xf6a6bb],
  ] as const)
    put(g, sph(0.027, 10), mat(c, 0.7), 0.37 + dx, 0.765, -0.02 + dz);
}

/** The Crystal Grid: a round pedestal table inlaid with a star, a cluster in the middle and points round it. */
function crystalGrid(g: G) {
  const wood = mat(WOOD, 0.4);
  put(
    g,
    lathe('grid-pedestal', [
      [0, 0],
      [0.24, 0],
      [0.25, 0.025],
      [0.12, 0.07],
      [0.06, 0.16],
      [0.085, 0.27],
      [0.055, 0.38],
      [0.12, 0.47],
      [0.2, 0.5],
      [0, 0.5],
    ]),
    wood,
  );
  put(g, cyl(0.39, 0.37, 0.045, 40), wood, 0, 0.522, 0);
  put(g, torus(0.375, 0.014), mat(BRASS, 0.28), 0, 0.545, 0).rotation.x = Math.PI / 2;
  put(g, cyl(0.345, 0.345, 0.008, 40), mat(0x33284a, 0.35), 0, 0.548, 0);
  for (let i = 0; i < 6; i++)
    put(g, rbox(0.6, 0.006, 0.01, 0.002), mat(BRASS, 0.3), 0, 0.553, 0).rotation.y = (i / 6) * Math.PI;
  put(g, torus(0.22, 0.005), mat(BRASS, 0.3), 0, 0.553, 0).rotation.x = Math.PI / 2;
  const quartz = idle(mat(0xd9c8f5, 0.1, 0.35), { kind: 'glint', pace: 0.9 });
  const rose = idle(mat(0xf2b8d6, 0.1, 0.28), { kind: 'glint', pace: 0.9 });
  /** A six-sided crystal with a pointed end. */
  const point = (r: number, h: number) =>
    joined(`fine-crystal|${r}|${h}`, [
      [cyl(r, r * 0.86, h * 0.72, 6), 0, h * 0.36, 0],
      [cyl(0.001, r, h * 0.28, 6), 0, h * 0.86, 0],
    ]);
  put(g, point(0.062, 0.38), quartz, 0, 0.55, 0);
  for (const [a, h] of [
    [0.4, 0.22],
    [1.9, 0.17],
    [3.2, 0.24],
    [4.9, 0.18],
  ] as const) {
    const p = put(g, point(0.036, h), quartz, Math.cos(a) * 0.055, 0.55, Math.sin(a) * 0.055);
    p.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = i % 2 ? 0.3 : 0.22;
    const p = put(
      g,
      point(i % 2 ? 0.024 : 0.036, i % 2 ? 0.09 : 0.18),
      i % 2 ? rose : quartz,
      Math.cos(a) * r,
      0.55,
      Math.sin(a) * r,
    );
    p.rotation.y = a;
  }
}

/** The Lounger: a bent-wood daybed with a buttoned cushion, a bolster and a knitted throw. */
function lounger(g: G) {
  const wood = mat(WOOD_DARK, 0.4);
  for (const [sx, sz] of CORNERS) {
    const leg = put(g, cyl(0.038, 0.024, 0.2, 14), wood, sx * 0.31, 0.1, sz * 0.74);
    leg.rotation.set(sz * 0.16, 0, -sx * 0.12);
    put(g, cyl(0.026, 0.026, 0.03, 12), mat(BRASS, 0.3), sx * 0.322, 0.016, sz * 0.756);
  }
  for (const s of [-1, 1]) put(g, rbox(0.055, 0.09, 1.84, 0.025), wood, s * 0.37, 0.215, 0);
  put(g, rbox(0.72, 0.04, 1.8, 0.015), wood, 0, 0.21, 0);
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
    put(g, rbox(0.775, 0.012, 0.03, 0.005), mat(c, 0.9), 0, 0.416, 0.5 + i * 0.06);
  for (let i = 0; i < 13; i++) put(g, capsule(0.01, 0.035), mat(0xece2cc, 0.9), -0.36 + i * 0.06, 0.2, 0.912);
  partsOf(g).linens = blanket;
}

/** The Needle Cabinet: an apothecary's chest in red lacquer, with twenty little drawers, each labeled, and jars on top. */
function needleCabinet(g: G) {
  const lacquer = mat(LACQUER, 0.3);
  for (const [sx, sz] of CORNERS) put(g, rbox(0.09, 0.1, 0.09, 0.03), lacquer, sx * 0.38, 0.05, -0.18 + sz * 0.18);
  put(g, rbox(0.88, 1.18, 0.48, 0.025), lacquer, 0, 0.68, -0.18);
  put(g, rbox(0.98, 0.05, 0.56, 0.022), lacquer, 0, 1.295, -0.17);
  put(g, rbox(0.94, 0.035, 0.52, 0.015), mat(BRASS, 0.3), 0, 0.1, -0.18);
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 4; col++) {
      const [x, y] = [-0.3 + col * 0.2, 0.22 + row * 0.215];
      put(g, rbox(0.178, 0.19, 0.03, 0.012), mat((row + col) % 2 ? 0xb67a48 : 0xa96c3d, 0.4), x, y, 0.068);
      put(g, rbox(0.082, 0.045, 0.008, 0.003), mat(0xf5ead2, 0.8), x, y + 0.045, 0.086);
      put(g, torus(0.02, 0.0055), mat(BRASS, 0.25), x, y - 0.028, 0.092);
      put(g, sph(0.01, 8), mat(BRASS, 0.25), x, y - 0.006, 0.088);
    }
  for (const [x, c, s] of [
    [0.32, 0x86a86b, 1.1],
    [0.18, 0xd9b36a, 0.9],
  ] as const) {
    put(g, cyl(0.055 * s, 0.055 * s, 0.11 * s, 18), mat(c, 0.6), x, 1.33 + 0.055 * s, -0.17);
    put(g, cyl(0.062 * s, 0.062 * s, 0.14 * s, 18), GLASS, x, 1.325 + 0.07 * s, -0.17);
    put(g, cyl(0.05 * s, 0.056 * s, 0.03, 16), mat(WOOD, 0.5), x, 1.33 + 0.15 * s, -0.17);
  }
  for (const [y, z, c] of [
    [1.365, -0.2, 0xf3e6c6],
    [1.365, -0.1, 0xe6d2a4],
    [1.445, -0.15, 0xf3e6c6],
  ] as const) {
    put(g, cyl(0.043, 0.043, 0.46, 16), mat(c, 0.8), -0.17, y, z).rotation.z = Math.PI / 2;
    put(g, cyl(0.0455, 0.0455, 0.05, 16), mat(0xb8364a, 0.7), -0.17, y, z).rotation.z = Math.PI / 2;
  }
}

/** The Moxa Burner: a bronze censer on a turned stand, two ringed handles, and smoldering sticks in ash. */
function moxaBurner(g: G) {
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

/** The Stretch Rack: a timber and steel rack with rolled mats, kettlebells, a ball and bands on hooks. */
function stretchRack(g: G) {
  const steel = mat(0x2f3640, 0.45);
  const shelf = mat(WOOD, 0.45);
  for (const s of [-1, 1])
    for (const z of [-0.28, 0.08]) {
      put(g, rbox(0.045, 1.24, 0.045, 0.014), steel, s * 0.37, 0.62, z);
      put(g, cyl(0.03, 0.035, 0.02, 12), mat(DARK, 0.7), s * 0.37, 0.01, z);
    }
  for (const s of [-1, 1]) for (const y of [0.2, 1.2]) put(g, rbox(0.035, 0.035, 0.36, 0.01), steel, s * 0.37, y, -0.1);
  for (const y of [0.2, 0.58, 0.96]) {
    for (const z of [-0.23, -0.1, 0.03]) put(g, rbox(0.7, 0.025, 0.115, 0.01), shelf, 0, y, z);
    put(g, capsule(0.009, 0.68), mat(CHROME, 0.3), 0, y + 0.06, 0.095).rotation.z = Math.PI / 2;
  }
  // mats rolled up, their spiral ends out to the side, and straps round them
  for (const [y, z, c, r] of [
    [0.68, -0.2, 0xe76f51, 0.085],
    [0.68, -0.01, 0xe9c46a, 0.085],
    [1.06, -0.11, 0x4a9fe0, 0.09],
  ] as const) {
    put(g, cyl(r, r, 0.6, 22), mat(c, 0.92), 0, y, z).rotation.z = Math.PI / 2;
    for (const s of [-1, 1])
      for (const k of [0.92, 0.58, 0.24])
        put(g, torus(r * k, r * 0.12), mat(c, 0.92), s * 0.3, y, z).rotation.y = Math.PI / 2;
    for (const x of [-0.16, 0.16])
      put(g, torus(r + 0.004, 0.007), mat(0x2b3038, 0.7), x, y, z).rotation.y = Math.PI / 2;
  }
  for (const [x, c, s] of [
    [-0.24, 0x8a6fd1, 1],
    [-0.04, 0x2fa8a0, 0.86],
    [0.13, 0xe76f51, 0.74],
  ] as const) {
    put(g, sph(0.085 * s, 18), mat(c, 0.4), x, 0.215 + 0.082 * s, -0.08);
    put(g, torus(0.05 * s, 0.015 * s), mat(0x2b3038, 0.45), x, 0.22 + 0.185 * s, -0.08);
  }
  put(g, sph(0.095, 20), mat(0xf2b7a0, 0.55), 0.27, 0.31, -0.08);
  for (const [y, c, z] of [
    [0.85, 0xe5484d, 0.0],
    [0.72, 0x3bb273, 0.09],
    [0.86, 0xf2c14e, -0.13],
  ] as const) {
    put(g, capsule(0.01, 0.03), mat(CHROME, 0.3), 0.405, y + 0.1, z).rotation.z = Math.PI / 2;
    put(g, torus(0.08, 0.014), mat(c, 0.6), 0.42, y + 0.012, z).rotation.y = Math.PI / 2;
  }
}

/** A swivel chair on five casters, with a shaped back and arms. Its seat is where the plain one's is. */
function deskChair(g: G, x: number, z: number, back: number, color: number) {
  const metal = mat(CHROME, 0.3);
  const cloth = mat(color, 0.92);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const arm = put(g, capsule(0.017, 0.17), metal, x + Math.cos(a) * 0.105, 0.065, z + Math.sin(a) * 0.105);
    arm.rotation.set(0, -a, Math.PI / 2);
    put(g, sph(0.03, 12), mat(DARK, 0.6), x + Math.cos(a) * 0.2, 0.03, z + Math.sin(a) * 0.2);
  }
  put(g, cyl(0.03, 0.036, 0.25, 14), metal, x, 0.19, z);
  put(g, rbox(0.47, 0.095, 0.38, 0.045), cloth, x, 0.362, z + back * 0.05);
  put(g, rbox(0.07, 0.3, 0.025, 0.01), metal, x, 0.48, z + back * 0.27);
  put(g, rbox(0.44, 0.42, 0.085, 0.042), cloth, x, 0.7, z + back * 0.23).rotation.x = back * 0.08;
  put(g, rbox(0.36, 0.014, 0.092, 0.006), mat(0xf4ecdc, 0.8), x, 0.79, z + back * 0.226).rotation.x = back * 0.08;
}

/** The Consulting Desk: a partners' desk with panels, drawers and a leather top, a lamp, a computer and papers. */
function consultDesk(g: G) {
  const wood = mat(WOOD_DARK, 0.4);
  const panel = mat(0x7d4f30, 0.42);
  put(g, rbox(1.76, 0.05, 0.68, 0.018), wood, 0, 0.03, 0);
  put(g, rbox(1.66, 0.6, 0.5, 0.02), wood, 0, 0.35, 0);
  for (const s of [-1, 1]) {
    put(g, rbox(0.5, 0.62, 0.68, 0.025), wood, s * 0.62, 0.35, 0);
    for (const f of [-1, 1])
      for (let i = 0; i < 3; i++) {
        put(g, rbox(0.42, 0.165, 0.018, 0.008), panel, s * 0.62, 0.15 + i * 0.19, f * 0.342);
        put(g, capsule(0.009, 0.09), mat(BRASS, 0.28), s * 0.62, 0.16 + i * 0.19, f * 0.362).rotation.z = Math.PI / 2;
      }
    put(g, rbox(0.018, 0.48, 0.52, 0.008), panel, s * 0.872, 0.35, 0);
  }
  put(g, rbox(1.92, 0.07, 0.84, 0.028), mat(WOOD, 0.36), 0, 0.7, 0);
  put(g, rbox(1.62, 0.012, 0.58, 0.004), mat(0x2f5d56, 0.5), 0, 0.733, 0);
  // the computer, with a keyboard, its screen lit on the consultant's side
  put(g, rbox(0.54, 0.36, 0.028, 0.014), mat(0x2b3038, 0.4), 0.45, 1.02, -0.05);
  put(g, rbox(0.5, 0.31, 0.006, 0.003), mat(0x9fd8ea, 0.3, 0.5), 0.45, 1.025, -0.067);
  put(g, rbox(0.045, 0.15, 0.03, 0.01), mat(CHROME, 0.3), 0.45, 0.81, -0.03);
  put(g, rbox(0.22, 0.014, 0.16, 0.006), mat(CHROME, 0.3), 0.45, 0.746, -0.04);
  put(g, rbox(0.38, 0.018, 0.13, 0.008), mat(0xf2efe8, 0.5), 0.42, 0.75, -0.24);
  // a banker's lamp
  put(g, cyl(0.065, 0.075, 0.022, 20), mat(BRASS, 0.28), 0.78, 0.75, 0.16);
  put(g, cyl(0.012, 0.012, 0.24, 10), mat(BRASS, 0.28), 0.78, 0.87, 0.16);
  put(g, capsule(0.055, 0.14), mat(0x2f8f6c, 0.25, 0.25), 0.78, 1.0, 0.16).rotation.z = Math.PI / 2;
  // papers, a pen, a mug and a jar of tongue depressors
  put(g, rbox(0.3, 0.012, 0.38, 0.004), mat(WHITE, 0.8), -0.5, 0.745, 0.05).rotation.y = 0.06;
  put(g, rbox(0.3, 0.012, 0.38, 0.004), mat(0xf6f1e6, 0.8), -0.49, 0.757, 0.05).rotation.y = -0.05;
  for (let i = 0; i < 6; i++)
    put(g, rbox(0.2 - (i % 3) * 0.03, 0.003, 0.012, 0.001), mat(0x8d99ae, 0.8), -0.51, 0.765, -0.08 + i * 0.045);
  put(g, capsule(0.007, 0.12), mat(0x2f6fb3, 0.4), -0.32, 0.752, 0.1).rotation.set(Math.PI / 2, 0, 0.5);
  put(g, cyl(0.043, 0.036, 0.09, 18), mat(0xe76f51, 0.35), 0.03, 0.782, 0.2);
  put(g, torus(0.026, 0.008), mat(0xe76f51, 0.35), 0.08, 0.785, 0.2);
  put(g, cyl(0.036, 0.036, 0.008, 18), mat(0x4b2f20, 0.3), 0.03, 0.822, 0.2);
  put(g, cyl(0.045, 0.045, 0.1, 18), GLASS, -0.14, 0.787, 0.24);
  for (let i = 0; i < 5; i++)
    put(g, rbox(0.014, 0.14, 0.004, 0.002), mat(WOOD, 0.6), -0.16 + i * 0.01, 0.81, 0.24).rotation.z = (i - 2) * 0.1;
  deskChair(g, -0.5, -0.88, -1, 0x3f7fb5);
  deskChair(g, -0.5, 0.88, 1, 0xe9a23b);
}

/** The filing Cabinet: enameled steel, three drawers with label holders and handles, folders and a plant on top. */
function cabinet(g: G) {
  put(g, rbox(0.78, 0.05, 0.58, 0.015), mat(0x4a5f70, 0.5), 0, 0.025, -0.1);
  put(g, rbox(0.8, 1.04, 0.6, 0.025), mat(0x6f93ad, 0.36), 0, 0.57, -0.1);
  for (let i = 0; i < 3; i++) {
    const y = 0.23 + i * 0.335;
    put(g, rbox(0.72, 0.31, 0.03, 0.014), mat(0x8bb0c9, 0.34), 0, y, 0.205);
    put(g, capsule(0.013, 0.2), mat(CHROME, 0.25), 0, y - 0.02, 0.245).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) put(g, rbox(0.02, 0.02, 0.03, 0.006), mat(CHROME, 0.25), s * 0.11, y - 0.02, 0.23);
    put(g, rbox(0.16, 0.06, 0.012, 0.004), mat(CHROME, 0.25), 0, y + 0.085, 0.222);
    put(g, rbox(0.14, 0.042, 0.014, 0.003), mat(0xfaf5e8, 0.8), 0, y + 0.085, 0.223);
  }
  put(g, cyl(0.018, 0.018, 0.012, 12), mat(CHROME, 0.25), 0.31, 1.03, 0.226).rotation.x = Math.PI / 2;
  for (const [i, c] of [0xe9c46a, 0xe76f51, 0xf3ead6].entries())
    put(g, rbox(0.36, 0.025, 0.28, 0.008), mat(c, 0.75), -0.14, 1.105 + i * 0.026, -0.1).rotation.y = (i - 1) * 0.09;
  put(g, cyl(0.075, 0.055, 0.12, 18), mat(0xf2ece0, 0.3), 0.23, 1.15, -0.12);
  put(g, leafBall(5, 40, 0.7, 0.4), mat(0x58a85c, 0.6), 0.23, 1.27, -0.12).scale.setScalar(0.105);
}

/** The Coffee Machine: an espresso machine with twin groups, gauges and a rail of cups, on a paneled counter. */
function coffeeMachine(g: G) {
  put(g, rbox(0.86, 0.08, 0.52, 0.02), mat(DARK, 0.6), 0, 0.04, -0.12);
  put(g, rbox(0.9, 0.72, 0.58, 0.02), mat(WOOD_DARK, 0.42), 0, 0.44, -0.12);
  for (const s of [-1, 1]) {
    put(g, rbox(0.4, 0.6, 0.02, 0.01), mat(0x7d4f30, 0.42), s * 0.215, 0.44, 0.175);
    put(g, capsule(0.009, 0.09), mat(BRASS, 0.28), s * 0.05, 0.55, 0.195);
  }
  put(g, rbox(0.98, 0.05, 0.7, 0.02), mat(0xf2ebdc, 0.22), 0, 0.825, -0.12);
  const steel = mat(CHROME, 0.2);
  put(g, rbox(0.56, 0.05, 0.4, 0.015), steel, -0.06, 0.875, -0.16);
  put(g, rbox(0.56, 0.36, 0.22, 0.045), mat(0xc4453a, 0.22), -0.06, 1.07, -0.26);
  put(g, rbox(0.56, 0.15, 0.4, 0.045), mat(0xc4453a, 0.22), -0.06, 1.19, -0.17);
  put(g, rbox(0.5, 0.012, 0.3, 0.005), steel, -0.06, 0.905, -0.1);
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

/** The Pool Table: carved legs, a rail with inlaid sights, cushions, leather pockets and two cues. */
function poolTable(g: G) {
  const wood = mat(WOOD_DARK, 0.32);
  const cloth = mat(0x2f8a5a, 0.95);
  for (const x of [-0.78, 0.78])
    for (const z of [-0.3, 0.3])
      put(
        g,
        lathe('pool-leg', [
          [0, 0],
          [0.05, 0],
          [0.06, 0.03],
          [0.035, 0.08],
          [0.06, 0.2],
          [0.085, 0.36],
          [0.05, 0.44],
          [0.09, 0.5],
          [0.09, 0.6],
          [0, 0.6],
        ]),
        wood,
        x,
        0,
        z,
      );
  put(g, rbox(1.8, 0.14, 0.8, 0.03), wood, 0, 0.64, 0);
  for (const s of [-1, 1]) {
    put(g, rbox(1.94, 0.1, 0.12, 0.035), wood, 0, 0.745, s * 0.405);
    put(g, rbox(0.12, 0.1, 0.86, 0.035), wood, s * 0.91, 0.745, 0);
    for (const x of [-0.42, 0.42]) put(g, rbox(0.74, 0.05, 0.045, 0.018), cloth, x, 0.772, s * 0.34);
    put(g, rbox(0.045, 0.05, 0.56, 0.018), cloth, s * 0.845, 0.772, 0);
    for (let i = 0; i < 7; i++)
      if (i !== 3) put(g, sph(0.009, 8), mat(0xf6efdc, 0.3), -0.66 + i * 0.22, 0.797, s * 0.41).scale.y = 0.3;
  }
  put(g, rbox(1.74, 0.03, 0.72, 0.008), cloth, 0, 0.75, 0);
  for (const x of [-0.85, 0, 0.85])
    for (const s of [-1, 1]) {
      const z = s * (x ? 0.35 : 0.372);
      put(g, cyl(0.055, 0.05, 0.014, 20), mat(0x15171b, 0.95), x, 0.79, z);
      put(g, torus(0.056, 0.013), mat(BRASS, 0.35), x, 0.795, z).rotation.x = Math.PI / 2;
    }
  for (const [x, z, c] of [
    [0.45, 0, WHITE],
    [-0.3, 0.05, 0xe5484d],
    [-0.42, -0.08, 0xf2c14e],
    [-0.46, 0.1, 0x3f7fb5],
    [-0.36, -0.16, 0x7a4f9a],
    [-0.52, 0.0, 0x1d1f24],
    [0.12, -0.2, 0xf08a4b],
    [0.62, 0.17, 0x2f8f6c],
  ] as const) {
    put(g, sph(0.04, 20), mat(c, 0.08), x, 0.803, z);
    if (c !== WHITE) put(g, sph(0.0165, 12), mat(WHITE, 0.15), x + 0.008, 0.829, z + 0.012);
  }
  for (const [z, turn] of [
    [0.24, 0.06],
    [0.3, -0.02],
  ] as const) {
    put(g, cyl(0.009, 0.017, 1.1, 12), mat(0xe2b877, 0.3), 0.2, 0.795, z).rotation.set(0, turn, Math.PI / 2);
    put(g, cyl(0.0175, 0.019, 0.3, 12), mat(0x2b2224, 0.35), 0.62, 0.795, z - Math.sin(turn) * 0.42).rotation.set(
      0,
      turn,
      Math.PI / 2,
    );
  }
}

/** The staff Fridge: a round-shouldered enamel fridge with chrome trim, notes and a drawing under magnets. */
function staffFridge(g: G) {
  const enamel = mat(0xf0e9d8, 0.22);
  const chrome = mat(CHROME, 0.2);
  for (const [sx, sz] of CORNERS) put(g, cyl(0.03, 0.03, 0.06, 12), chrome, sx * 0.28, 0.03, -0.1 + sz * 0.24);
  put(g, rbox(0.74, 1.62, 0.6, 0.11), enamel, 0, 0.87, -0.13);
  put(g, rbox(0.71, 0.4, 0.1, 0.05), enamel, 0, 1.44, 0.2);
  put(g, rbox(0.71, 1.1, 0.1, 0.05), enamel, 0, 0.67, 0.2);
  put(g, rbox(0.72, 0.014, 0.11, 0.006), chrome, 0, 1.232, 0.2);
  for (const [y, h] of [
    [1.38, 0.16],
    [1.02, 0.24],
  ] as const) {
    put(g, capsule(0.017, h), chrome, 0.27, y, 0.295);
    for (const s of [-1, 1])
      put(g, cyl(0.012, 0.012, 0.045, 10), chrome, 0.27, y + (s * h) / 2.3, 0.27).rotation.x = Math.PI / 2;
  }
  put(g, rbox(0.17, 0.04, 0.014, 0.006), chrome, -0.2, 1.55, 0.254);
  for (const [x, y, c, turn] of [
    [-0.18, 1.06, 0xf2e15e, 0.1],
    [0.02, 0.97, 0xf7a8c4, -0.15],
    [-0.12, 0.76, 0x9fe0b4, -0.05],
    [0.09, 0.62, 0xf2e15e, 0.2],
    [-0.08, 1.37, 0x9ccbf2, 0.12],
  ] as const) {
    put(g, rbox(0.14, 0.14, 0.006, 0.002), mat(c, 0.9), x, y, 0.254).rotation.z = turn;
    for (let i = 0; i < 2; i++)
      put(g, rbox(0.08, 0.007, 0.003, 0.001), mat(0x6b7280, 0.9), x, y + 0.02 - i * 0.03, 0.258).rotation.z = turn;
    put(g, cyl(0.014, 0.014, 0.014, 12), mat(0xe5484d, 0.3), x, y + 0.055, 0.262).rotation.x = Math.PI / 2;
  }
  put(g, rbox(0.4, 0.15, 0.26, 0.03), mat(0xc99c62, 0.9), -0.06, 1.75, -0.14);
  put(g, rbox(0.41, 0.03, 0.27, 0.01), mat(0xb0803f, 0.9), -0.06, 1.8, -0.14);
}

/** The Toilet: its stall of tongue-and-groove boards on a rail, a shaped pan, a lid, a cistern with a handle and a roll. */
function toilet(g: G) {
  const wall = mat(0x8fd3c1, 0.45);
  const rail = mat(0xf4efe2, 0.4);
  put(g, rbox(1.0, 1.14, 0.045, 0.012), wall, 0, 0.62, -0.465);
  for (let i = 0; i < 7; i++)
    put(g, rbox(0.012, 1.08, 0.012, 0.004), mat(0x79bfac, 0.5), -0.36 + i * 0.12, 0.62, -0.44);
  for (const s of [-1, 1]) {
    put(g, rbox(0.045, 1.1, 0.95, 0.012), wall, s * 0.475, 0.63, 0.005);
    put(g, rbox(0.075, 0.05, 0.98, 0.018), rail, s * 0.475, 1.2, 0.005);
    put(g, rbox(0.06, 1.2, 0.06, 0.018), rail, s * 0.475, 0.6, 0.46);
    put(g, cyl(0.02, 0.02, 0.08, 10), mat(CHROME, 0.25), s * 0.475, 0.04, -0.36);
  }
  put(g, rbox(1.0, 0.05, 0.075, 0.018), rail, 0, 1.2, -0.465);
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
  put(g, rbox(0.09, 0.09, 0.006, 0.002), mat(WHITE, 0.95), 0.4, 0.49, 0.155);
  partsOf(g).grime = china;
}

/** The Sink: a tiled splashback, an arched mirror with a lamp over it, a scalloped basin on a pedestal, taps and soap. */
function sink(g: G) {
  put(g, rbox(0.8, 1.7, 0.045, 0.012), mat(0x8fd3c1, 0.45), 0, 0.85, -0.46);
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 6; c++)
      put(
        g,
        rbox(0.118, 0.1, 0.014, 0.006),
        mat((r + c) % 2 ? 0xf6f1e6 : 0xd8efe8, 0.15),
        -0.305 + c * 0.122,
        0.9 + r * 0.104,
        -0.434,
      );
  put(g, rbox(0.56, 0.58, 0.03, 0.014), mat(BRASS, 0.3), 0, 1.37, -0.428);
  put(g, rbox(0.5, 0.52, 0.034, 0.008), mat(0xcdeaf4, 0.04), 0, 1.37, -0.424);
  for (const [x, y, l] of [
    [-0.07, 1.42, 0.3],
    [0.03, 1.36, 0.19],
  ] as const)
    put(g, rbox(0.022, l, 0.004, 0.002), mat(0xf4fcff, 0.1), x, y, -0.4055).rotation.z = -0.55;
  const china = mat(WHITE, 0.14);
  put(
    g,
    lathe('sink-foot', [
      [0, 0],
      [0.14, 0],
      [0.145, 0.03],
      [0.085, 0.1],
      [0.07, 0.4],
      [0.1, 0.64],
      [0.15, 0.7],
      [0, 0.7],
    ]),
    china,
    0,
    0,
    -0.18,
  );
  put(
    g,
    lathe('sink-basin', [
      [0, 0],
      [0.18, 0.01],
      [0.29, 0.1],
      [0.315, 0.16],
      [0.3, 0.18],
      [0.27, 0.165],
      [0.23, 0.1],
      [0, 0.06],
    ]),
    china,
    0,
    0.68,
    -0.17,
  ).scale.set(1.02, 1, 0.8);
  put(g, rbox(0.6, 0.05, 0.14, 0.02), china, 0, 0.835, -0.36);
  put(g, cyl(0.022, 0.022, 0.012, 16), mat(CHROME, 0.2), 0, 0.752, -0.17);
  const chrome = mat(CHROME, 0.18);
  put(g, cyl(0.018, 0.024, 0.14, 14), chrome, 0, 0.93, -0.35);
  put(g, torus(0.05, 0.014), chrome, 0, 0.99, -0.3).rotation.y = Math.PI / 2;
  for (const s of [-1, 1]) {
    put(g, cyl(0.015, 0.02, 0.05, 12), chrome, s * 0.12, 0.885, -0.35);
    for (const a of [0, Math.PI / 2])
      put(g, capsule(0.008, 0.045), chrome, s * 0.12, 0.915, -0.35).rotation.set(Math.PI / 2, 0, a);
  }
  bottle(g, 0.22, 0.86, -0.35, 0xf2a7b8, 0.55, CHROME);
}

/** The Shop Counter: a shopfront of shelves under a striped valance, stock in jars and boxes, a till and a card reader. */
function shopCounter(g: G) {
  const wood = mat(WOOD_DARK, 0.4);
  put(g, rbox(1.8, 0.82, 0.44, 0.02), mat(0xefe5d2, 0.5), 0, 0.42, -0.12);
  put(g, rbox(1.84, 0.06, 0.7, 0.02), wood, 0, 0.03, 0);
  put(g, rbox(1.96, 0.06, 0.76, 0.026), mat(WOOD, 0.32), 0, 0.89, -0.02);
  for (const x of [-0.88, 0, 0.88]) put(g, rbox(0.045, 0.8, 0.22, 0.014), wood, x, 0.44, 0.22);
  put(g, rbox(1.76, 0.035, 0.22, 0.012), wood, 0, 0.44, 0.22);
  for (let i = 0; i < 14; i++)
    put(g, rbox(0.127, 0.085, 0.02, 0.008), mat(i % 2 ? 0xfaf3e4 : TEAL, 0.7), -0.826 + i * 0.127, 0.825, 0.335);
  const spines = [0xb5523e, 0x2f7f7a, 0xe9c46a, 0x6d597a, 0x4d7ea8, 0xe76f51, 0x8ab17d, 0xb56576];
  for (let i = 0; i < 12; i++) {
    const h = 0.23 + ((i * 5) % 4) * 0.025;
    const x = -0.81 + i * 0.062;
    put(g, rbox(0.052, h, 0.16, 0.008), mat(spines[i % spines.length] ?? CREAM, 0.6), x, 0.065 + h / 2, 0.22);
    put(g, rbox(0.054, 0.012, 0.162, 0.003), mat(0xf5e6bd, 0.5), x, 0.065 + h * 0.76, 0.22);
  }
  for (const [i, c] of [0xe7d3b1, TEAL, 0xe28a5b, 0xe7d3b1, 0x8a6fd1].entries()) {
    put(
      g,
      rbox(0.14, 0.11, 0.14, 0.012),
      mat(c, 0.7),
      0.12 + (i % 4) * 0.17 + (i > 3 ? 0.08 : 0),
      i > 3 ? 0.235 : 0.12,
      0.22,
    );
    put(
      g,
      rbox(0.144, 0.112, 0.024, 0.004),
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
  put(g, rbox(0.34, 0.2, 0.04, 0.014), mat(0x2f343c, 0.4), -0.55, 1.12, -0.05).rotation.x = 0.35;
  put(g, rbox(0.3, 0.15, 0.006, 0.003), mat(0x9fe3d2, 0.3, 0.55), -0.55, 1.127, -0.074).rotation.x = 0.35;
  put(g, rbox(0.3, 0.012, 0.01, 0.004), mat(CHROME, 0.3), -0.55, 0.97, -0.285);
  put(g, rbox(0.09, 0.03, 0.15, 0.012), mat(0x3f4650, 0.4), -0.24, 0.94, 0.12).rotation.x = 0.2;
  put(g, rbox(0.066, 0.004, 0.05, 0.002), mat(0x9fe3d2, 0.3, 0.6), -0.24, 0.96, 0.09).rotation.x = 0.2;
  for (const [i, c] of [0xb5523e, 0x3f7fb5, 0xe9c46a].entries()) {
    put(g, rbox(0.28, 0.042, 0.2, 0.008), mat(c, 0.6), 0.1, 0.942 + i * 0.044, -0.06).rotation.y = (i - 1) * 0.12;
    put(g, rbox(0.27, 0.03, 0.202, 0.004), mat(0xf8f2e4, 0.8), 0.104, 0.942 + i * 0.044, -0.058).rotation.y =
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

/** The Snack Machine: a cabinet with a lit header, spirals of snacks behind glass, a keypad, a coin slot and a hatch. */
function snackMachine(g: G) {
  const body = mat(0xd5803a, 0.28);
  put(g, rbox(0.8, 0.07, 0.6, 0.015), mat(DARK, 0.6), 0, 0.035, -0.1);
  put(g, rbox(0.88, 1.52, 0.68, 0.045), body, 0, 0.83, -0.1);
  put(g, rbox(0.8, 0.19, 0.05, 0.02), mat(0xfff0cf, 0.4, 0.7), 0, 1.47, 0.235);
  for (const [i, c] of [0xe5484d, TEAL, 0xe9c46a].entries())
    put(g, sph(0.045, 14), mat(c, 0.3), -0.2 + i * 0.2, 1.47, 0.262).scale.z = 0.35;
  const lamp = owned(
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, roughness: 0.4, emissive: 0xfff3c4, emissiveIntensity: 0.35 }),
  );
  put(g, rbox(0.6, 0.86, 0.03, 0.01), lamp, -0.09, 0.92, 0.232);
  partsOf(g).lamp = lamp;
  for (const s of [-1, 1]) {
    put(g, rbox(0.03, 0.92, 0.06, 0.012), mat(CHROME, 0.25), -0.09 + s * 0.31, 0.92, 0.25);
    put(g, rbox(0.65, 0.03, 0.06, 0.012), mat(CHROME, 0.25), -0.09, 0.92 + s * 0.45, 0.25);
  }
  const wraps = [0xe5484d, 0x3f9c94, 0xe9c46a, 0x7a4f9a, 0xf08a4b];
  for (let r = 0; r < 4; r++) {
    put(g, rbox(0.58, 0.014, 0.05, 0.005), mat(CHROME, 0.3), -0.09, 0.555 + r * 0.21, 0.262);
    for (let c = 0; c < 4; c++) {
      const [x, y] = [-0.3 + c * 0.14, 0.632 + r * 0.21];
      const color = wraps[(r * 2 + c) % wraps.length] ?? CREAM;
      if (r % 2) put(g, cyl(0.036, 0.036, 0.12, 16), mat(color, 0.2), x, y, 0.262);
      else put(g, rbox(0.1, 0.135, 0.036, 0.014), mat(color, 0.3), x, y, 0.262).rotation.z = (c % 2 ? 1 : -1) * 0.04;
      put(g, rbox(0.066, 0.034, r % 2 ? 0.08 : 0.04, 0.004), mat(0xfbf6ea, 0.5), x, y + 0.012, 0.263);
    }
  }
  put(g, rbox(0.14, 0.3, 0.03, 0.012), mat(0x2f343c, 0.4), 0.335, 1.0, 0.245);
  put(g, rbox(0.1, 0.045, 0.006, 0.002), mat(0x9fe3d2, 0.3, 0.8), 0.335, 1.11, 0.262);
  for (let i = 0; i < 9; i++)
    put(
      g,
      rbox(0.024, 0.024, 0.012, 0.004),
      mat(0xe8e4da, 0.5),
      0.303 + (i % 3) * 0.032,
      1.05 - Math.floor(i / 3) * 0.034,
      0.262,
    );
  put(g, rbox(0.012, 0.05, 0.012, 0.003), mat(CHROME, 0.2), 0.335, 0.9, 0.262);
  put(g, rbox(0.62, 0.17, 0.04, 0.016), mat(0x23272e, 0.5), -0.09, 0.32, 0.235);
  put(g, rbox(0.56, 0.12, 0.02, 0.008), mat(0x454c56, 0.3), -0.09, 0.32, 0.258).rotation.x = -0.12;
}

/** The Magazine Rack: a spindled wooden rack with leaning covers, each with a masthead and a picture. */
function magazineRack(g: G) {
  const wood = mat(WOOD, 0.42);
  for (const s of [-1, 1]) {
    put(g, rbox(0.05, 1.0, 0.36, 0.022), wood, s * 0.345, 0.5, -0.09);
    put(g, sph(0.035, 14), wood, s * 0.345, 1.02, -0.09);
  }
  put(g, rbox(0.66, 0.08, 0.04, 0.016), wood, 0, 0.93, -0.24);
  put(g, rbox(0.66, 0.86, 0.025, 0.01), mat(0xf1e8d6, 0.6), 0, 0.49, -0.25);
  const covers = [0xe76f51, 0x5fa8d3, 0xe9c46a, 0x8ab17d, 0xb56576, 0x2f7f7a];
  for (let row = 0; row < 3; row++) {
    put(g, rbox(0.64, 0.025, 0.26, 0.01), wood, 0, 0.19 + row * 0.28, -0.09);
    put(g, capsule(0.012, 0.62), mat(BRASS, 0.3), 0, 0.27 + row * 0.28, 0.05).rotation.z = Math.PI / 2;
    for (let c = 0; c < 2; c++) {
      const color = covers[(row * 2 + c) % covers.length] ?? CREAM;
      const issue = new THREE.Group();
      put(issue, rbox(0.25, 0.26, 0.018, 0.005), mat(0xfaf5ea, 0.8), 0.006, -0.004, -0.012);
      put(issue, rbox(0.25, 0.26, 0.014, 0.005), mat(color, 0.35), 0, 0, 0);
      put(issue, rbox(0.2, 0.04, 0.004, 0.002), mat(0xfdf8ec, 0.5), 0, 0.092, 0.0085);
      put(issue, sph(0.06, 18), mat(row % 2 ? 0xfdf0d0 : 0xf2c9a8, 0.5), c ? 0.03 : -0.03, -0.02, 0.007).scale.z = 0.06;
      put(issue, rbox(0.12, 0.014, 0.004, 0.002), mat(0xfdf8ec, 0.5), c ? -0.04 : 0.04, -0.1, 0.0085);
      issue.position.set(-0.15 + c * 0.3, 0.335 + row * 0.28, -0.03);
      issue.rotation.set(-0.27, 0, (row + c) % 2 ? 0.03 : -0.03);
      g.add(issue);
    }
  }
}

/** The Fire Extinguisher: a cylinder with a gauge, a lever, a pin and a hose to its horn, on a stand with a sign. */
function fireExtinguisher(g: G) {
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
  put(g, rbox(0.06, 0.06, 0.012, 0.004), red, 0, 0.29, 0.1);
  put(g, cyl(0.026, 0.03, 0.05, 14), mat(CHROME, 0.25), 0, 0.68, 0);
  put(g, rbox(0.16, 0.018, 0.034, 0.008), black, 0.055, 0.7, 0);
  put(g, rbox(0.16, 0.016, 0.03, 0.007), black, 0.05, 0.745, 0).rotation.z = 0.2;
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

/** The Whiteboard: an aluminum frame on a wheeled easel, a lesson drawn in three pens, magnets and an eraser. */
function whiteboard(g: G) {
  const metal = mat(0xb4bcc6, 0.28);
  put(g, rbox(1.84, 1.06, 0.045, 0.02), metal, 0, 1.15, -0.29);
  put(g, rbox(1.73, 0.95, 0.03, 0.006), mat(0xfcfcfa, 0.12), 0, 1.15, -0.262);
  put(g, rbox(1.4, 0.02, 0.1, 0.008), metal, 0, 0.625, -0.21);
  put(g, rbox(1.4, 0.035, 0.014, 0.005), metal, 0, 0.637, -0.163);
  for (const x of [-0.8, 0.8]) {
    put(g, cyl(0.024, 0.024, 1.6, 14), metal, x, 0.85, -0.32);
    put(g, rbox(0.05, 0.04, 0.5, 0.018), metal, x, 0.07, -0.3);
    for (const z of [-0.52, -0.08]) put(g, sph(0.034, 12), mat(DARK, 0.6), x, 0.034, z);
  }
  /** A stroke of pen. */
  const stroke = (x: number, y: number, l: number, turn: number, c: number, w = 0.016) =>
    put(g, capsule(w / 2, l), mat(c, 0.6), x, y, -0.244).rotation.set(0, 0, Math.PI / 2 + turn);
  const [red, blue, dark] = [0xe5484d, 0x3f7fb5, 0x3a4048];
  // a back, with where to press on it
  put(g, sph(0.095, 18), mat(0xf0c8a8, 0.7), -0.5, 1.46, -0.246).scale.z = 0.05;
  put(g, rbox(0.34, 0.5, 0.008, 0.004), mat(0xf0c8a8, 0.7), -0.5, 1.13, -0.247);
  stroke(-0.5, 1.13, 0.4, Math.PI / 2, 0xc98a6a, 0.012);
  for (const [dx, y] of [
    [-0.09, 1.28],
    [0.09, 1.28],
    [-0.08, 1.12],
    [0.08, 1.12],
    [-0.07, 0.97],
    [0.07, 0.97],
  ] as const) {
    put(g, torus(0.026, 0.006), mat(red, 0.6), -0.5 + dx, y, -0.241);
  }
  stroke(-0.16, 1.28, 0.24, 0.12, blue);
  stroke(-0.255, 1.29, 0.06, 0.8, blue);
  stroke(-0.255, 1.25, 0.06, -0.6, blue);
  stroke(0.45, 1.5, 0.52, 0, dark, 0.026);
  for (let i = 0; i < 5; i++) {
    put(g, sph(0.017, 10), mat(i % 2 ? blue : red, 0.6), 0.16, 1.36 - i * 0.115, -0.243).scale.z = 0.3;
    stroke(0.47 - (i % 2) * 0.06, 1.36 - i * 0.115, 0.46 - (i % 2) * 0.13, 0.01, dark, 0.014);
  }
  for (const [x, c] of [
    [-0.35, red],
    [-0.2, blue],
    [-0.05, 0x3bb273],
  ] as const)
    put(g, capsule(0.013, 0.09), mat(c, 0.4), x, 0.65, -0.205).rotation.z = Math.PI / 2;
  put(g, rbox(0.15, 0.045, 0.06, 0.012), mat(0x39424e, 0.8), 0.35, 0.658, -0.205);
  for (const [x, y, c] of [
    [0.78, 1.55, 0xf2c14e],
    [0.78, 1.47, red],
  ] as const)
    put(g, cyl(0.022, 0.022, 0.018, 16), mat(c, 0.3), x, y, -0.243).rotation.x = Math.PI / 2;
}

/** The Study Desk: a school desk with a drawer and a crossbar, open notes, a stack of books, pencils and a globe. */
function studyDesk(g: G) {
  const wood = mat(WOOD, 0.4);
  put(g, rbox(0.88, 0.04, 0.58, 0.016), wood, 0, 0.635, -0.02);
  put(g, rbox(0.8, 0.1, 0.5, 0.014), mat(0xc58f58, 0.45), 0, 0.57, -0.02);
  put(g, rbox(0.34, 0.075, 0.016, 0.006), wood, 0, 0.57, 0.236);
  put(g, sph(0.013, 10), mat(BRASS, 0.3), 0, 0.57, 0.25);
  for (const [sx, sz] of CORNERS)
    put(g, cyl(0.026, 0.017, 0.54, 12), wood, sx * 0.36, 0.27, -0.03 + sz * 0.2).rotation.set(sz * 0.06, 0, -sx * 0.06);
  put(g, capsule(0.012, 0.66), wood, 0, 0.18, -0.24).rotation.z = Math.PI / 2;
  for (const s of [-1, 1])
    put(g, rbox(0.15, 0.014, 0.21, 0.006), mat(0xfaf6ea, 0.8), -0.12 + s * 0.076, 0.665, 0.06).rotation.z = -s * 0.07;
  put(g, rbox(0.32, 0.008, 0.225, 0.003), mat(0x5f9440, 0.6), -0.12, 0.658, 0.06);
  for (let i = 0; i < 8; i++)
    put(
      g,
      rbox(0.1, 0.002, 0.007, 0.001),
      mat(0x8d99ae, 0.8),
      -0.196 + (i % 2) * 0.152,
      0.676,
      -0.01 + Math.floor(i / 2) * 0.034,
    );
  for (const [i, c] of [0xe76f51, 0x4d7ea8, 0xe9c46a].entries())
    put(g, rbox(0.2, 0.034, 0.15, 0.007), mat(c, 0.6), -0.28, 0.673 + i * 0.035, -0.19).rotation.y = (i - 1) * 0.14;
  put(g, cyl(0.034, 0.03, 0.085, 16), mat(TEAL, 0.3), 0.32, 0.7, 0.1);
  for (const [dx, c] of [
    [-0.012, 0xf2c14e],
    [0.004, 0xe5484d],
    [0.014, 0x3f7fb5],
  ] as const)
    put(g, capsule(0.0055, 0.12), mat(c, 0.5), 0.32 + dx, 0.765, 0.1).rotation.z = -dx * 14;
  put(g, cyl(0.045, 0.055, 0.02, 18), mat(BRASS, 0.3), 0.25, 0.665, -0.18);
  put(g, sph(0.085, 24), mat(0x4a9fc4, 0.3), 0.25, 0.79, -0.18);
  for (const [a, y, s] of [
    [0.4, 0.02, 1],
    [1.6, -0.02, 0.8],
    [2.9, 0.035, 0.7],
    [4.4, 0.0, 0.9],
  ] as const)
    put(g, sph(0.036 * s, 12), mat(0x7fb765, 0.6), 0.25 + Math.cos(a) * 0.06, 0.79 + y, -0.18 + Math.sin(a) * 0.06);
  put(g, torus(0.094, 0.006), mat(BRASS, 0.3), 0.25, 0.79, -0.18).rotation.y = 0.6;
  deskChair(g, 0, 0.82, 1, 0x5f9440);
}

/** The Bookcase: an open case with a cornice and a plinth, four shelves of bound books, jars and a trailing plant. */
function bookcase(g: G) {
  const wood = mat(WOOD_DARK, 0.4);
  put(g, rbox(1.84, 0.09, 0.42, 0.02), wood, 0, 0.045, -0.25);
  put(g, rbox(1.78, 1.6, 0.03, 0.008), mat(0x6f4529, 0.6), 0, 0.82, -0.435);
  for (const x of [-0.88, 0, 0.88]) put(g, rbox(0.05, 1.56, 0.38, 0.014), wood, x, 0.83, -0.25);
  put(g, rbox(1.9, 0.07, 0.46, 0.025), wood, 0, 1.63, -0.24);
  put(g, rbox(1.84, 0.03, 0.43, 0.01), mat(BRASS, 0.35), 0, 1.585, -0.24);
  for (const y of [0.1, 0.6, 1.1]) put(g, rbox(1.76, 0.035, 0.37, 0.012), wood, 0, y, -0.25);
  const spines = [0xb5523e, 0x2f7f7a, 0xe9c46a, 0x6d597a, 0x4d7ea8, 0xe76f51, 0x8ab17d, 0xb56576, 0x3a4a63, 0xc9b38a];
  for (let shelf = 0; shelf < 3; shelf++)
    for (const side of [-1, 1]) {
      let x = side < 0 ? -0.845 : 0.035;
      const end = x + (shelf === 1 && side > 0 ? 0.42 : shelf === 2 && side < 0 ? 0.5 : 0.8);
      for (let i = 0; x < end - 0.05; i++) {
        const w = 0.042 + ((i * 3 + shelf + side) % 4) * 0.012;
        const h = 0.27 + ((i * 5 + shelf * 2) % 4) * 0.035;
        const y = 0.12 + shelf * 0.5 + h / 2;
        put(
          g,
          rbox(w, h, 0.24, 0.01),
          mat(spines[(i * 7 + shelf * 3 + side + 1) % spines.length] ?? CREAM, 0.55),
          x + w / 2,
          y,
          -0.23,
        ).castShadow = false;
        put(g, rbox(w + 0.002, 0.012, 0.243, 0.002), mat(0xe8c982, 0.4), x + w / 2, y + h * 0.3, -0.23).castShadow =
          false;
        x += w + 0.004;
      }
    }
  put(g, sph(0.085, 20), mat(0x4a9fc4, 0.3), 0.58, 0.74, -0.2);
  put(g, cyl(0.05, 0.06, 0.03, 18), mat(BRASS, 0.3), 0.58, 0.635, -0.2);
  put(g, cyl(0.06, 0.045, 0.12, 18), mat(0xf2ece0, 0.3), -0.2, 1.18, -0.2);
  put(g, leafBall(4, 40, 0.8, 0.42), mat(0x58a85c, 0.6), -0.2, 1.32, -0.18).scale.setScalar(0.12);
  bottle(g, 0.76, 0.62, -0.2, 0x7a5aa8, 0.9);
}

/** The Koi Pond's surround, over the game's own water and fish: two courses of river stones, reeds and a stone lantern. */
export function koiPond(g: G, plain: (g: G) => void) {
  plain(g);
  // the plain rim goes, and a natural one takes its place
  for (const o of [...g.children])
    if (o instanceof THREE.Mesh && o.position.y === 0.08 && Math.hypot(o.position.x, o.position.z) > 0.7) g.remove(o);
  const grays = [0xb7ae9f, 0xa39a8d, 0xc6bdae, 0x8f8a82];
  for (let i = 0; i < 38; i++) {
    const a = (i / 19) * Math.PI * 2 + (i >= 19 ? 0.16 : 0);
    const inner = i >= 19;
    const [k, r] = [Math.abs(Math.sin(i * 12.9)), inner ? 0.79 : 0.9];
    const rock = put(
      g,
      sph(0.12 + 0.045 * k, 14),
      mat(grays[i % grays.length] ?? CREAM, 0.85),
      Math.cos(a) * r,
      inner ? 0.105 : 0.055,
      Math.sin(a) * r,
    );
    rock.scale.set(1.15, 0.62 + 0.2 * k, 0.86);
    rock.rotation.y = -a + Math.PI / 2 + k;
  }
  for (const [x, z, h, lean] of [
    [-0.62, 0.32, 0.5, 0.14],
    [-0.66, 0.24, 0.38, 0.3],
    [-0.57, 0.38, 0.42, -0.1],
    [-0.7, 0.34, 0.3, 0.4],
    [0.62, 0.42, 0.34, -0.25],
    [0.57, 0.48, 0.44, -0.08],
  ] as const) {
    put(g, cyl(0.004, 0.013, h, 6), mat(0x5f9e4f, 0.7), x, 0.1 + h / 2, z).rotation.z = lean;
    put(g, capsule(0.018, 0.07), mat(0x7a5232, 0.8), x - lean * h * 0.5, 0.1 + h, z).rotation.z = lean;
  }
  for (const [x, z] of [
    [0.45, 0.3],
    [-0.4, -0.35],
  ] as const)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const petal = put(g, sph(0.03, 10), mat(0xf4a6bb, 0.6), x + Math.cos(a) * 0.03, 0.165, z + Math.sin(a) * 0.03);
      petal.scale.set(0.6, 1.1, 0.6);
      petal.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    }
  const stone = mat(0xa9a194, 0.9);
  const [lx, lz] = [0.64, -0.6];
  put(g, cyl(0.1, 0.12, 0.08, 6), stone, lx, 0.16, lz);
  put(g, cyl(0.045, 0.06, 0.2, 8), stone, lx, 0.3, lz);
  put(g, cyl(0.1, 0.07, 0.05, 6), stone, lx, 0.42, lz);
  put(g, cyl(0.055, 0.055, 0.1, 6), mat(0xffd693, 0.5, 1.1), lx, 0.49, lz);
  for (let i = 0; i < 6; i++)
    put(
      g,
      rbox(0.018, 0.1, 0.018, 0.004),
      stone,
      lx + Math.cos((i / 6) * Math.PI * 2) * 0.068,
      0.49,
      lz + Math.sin((i / 6) * Math.PI * 2) * 0.068,
    );
  put(g, cyl(0.03, 0.16, 0.09, 6), stone, lx, 0.58, lz);
  put(g, sph(0.028, 10), stone, lx, 0.64, lz);
}

/** The Fountain, over the game's own moving water: a carved basin with a lip and lions' rings, a fluted column. */
export function fountain(g: G, plain: (g: G) => void) {
  plain(g);
  const stone = mat(0xcfc7b8, 0.7);
  put(
    g,
    lathe(
      'fountain-basin',
      [
        [0.5, 0],
        [0.49, 0.045],
        [0.44, 0.1],
        [0.44, 0.22],
        [0.475, 0.255],
        [0.45, 0.28],
        [0.38, 0.265],
        [0.36, 0.2],
      ],
      40,
    ),
    stone,
  );
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    put(g, capsule(0.026, 0.08), stone, Math.cos(a) * 0.445, 0.155, Math.sin(a) * 0.445);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    put(g, capsule(0.017, 0.3), stone, Math.cos(a) * 0.09, 0.44, Math.sin(a) * 0.09);
  }
  put(g, torus(0.105, 0.022), stone, 0, 0.28, 0).rotation.x = Math.PI / 2;
  put(g, torus(0.105, 0.02), stone, 0, 0.63, 0).rotation.x = Math.PI / 2;
  put(g, torus(0.232, 0.017), stone, 0, 0.768, 0).rotation.x = Math.PI / 2;
}

/** The Aquarium, over the game's own water and fish: a paneled stand, pebbles, coral, a sunken arch and a lamp bar. */
export function aquarium(g: G, plain: (g: G) => void) {
  plain(g);
  const panel = mat(0xc58f58, 0.4);
  put(g, rbox(1.88, 0.05, 0.66, 0.018), mat(WOOD_DARK, 0.4), 0, 0.03, 0);
  put(g, rbox(1.88, 0.045, 0.66, 0.018), mat(WOOD_DARK, 0.4), 0, 0.59, 0);
  for (let i = 0; i < 3; i++) {
    put(g, rbox(0.54, 0.44, 0.016, 0.008), panel, -0.59 + i * 0.59, 0.31, 0.302);
    put(g, sph(0.018, 10), mat(BRASS, 0.3), -0.59 + i * 0.59 + (i === 1 ? -0.2 : 0.2), 0.34, 0.318);
  }
  for (let i = 0; i < 46; i++) {
    const [u, v] = [Math.abs(Math.sin(i * 7.3)), Math.abs(Math.sin(i * 3.7 + 1))];
    put(
      g,
      sph(0.022 + 0.014 * v, 8),
      mat([0xf2dfb4, 0xd9b98a, 0xc7d6d2, 0xe8b7a2][i % 4] ?? CREAM, 0.6),
      -0.82 + ((i * 0.618) % 1) * 1.64,
      0.675,
      -0.23 + u * 0.46,
    ).castShadow = false;
  }
  for (const [x, z, c, s] of [
    [-0.42, -0.1, 0xf07f6a, 1],
    [0.45, 0.02, 0xe89ac0, 0.85],
    [0.32, -0.14, 0xf2b24a, 0.8],
  ] as const)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const arm = put(
        g,
        capsule(0.02 * s, 0.13 * s),
        mat(c, 0.6),
        x + Math.cos(a) * 0.045 * s,
        0.76 * 1 + 0.02 * (i % 2),
        z + Math.sin(a) * 0.045 * s,
      );
      arm.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      put(g, sph(0.026 * s, 10), mat(c, 0.6), x + Math.cos(a) * 0.1 * s, 0.76 + 0.085 * s, z + Math.sin(a) * 0.1 * s);
    }
  for (const s of [-1, 1]) put(g, rbox(0.07, 0.2, 0.09, 0.02), mat(0xb7ae9f, 0.9), -0.02 + s * 0.1, 0.76, 0.06);
  put(g, torus(0.1, 0.04), mat(0xb7ae9f, 0.9), -0.02, 0.86, 0.06);
  for (const s of [-1, 1]) put(g, cyl(0.014, 0.014, 0.14, 10), mat(CHROME, 0.25), s * 0.7, 1.49, -0.27);
  put(g, rbox(1.5, 0.045, 0.1, 0.02), mat(0x2f343c, 0.4), 0, 1.57, -0.24);
  put(g, rbox(1.42, 0.012, 0.07, 0.004), mat(0xdff4ff, 0.3, 1.1), 0, 1.545, -0.24);
}

/** The equipment built anew. */
export const EQUIPMENT = {
  oil_trolley: oilTrolley,
  cupping_cart: cuppingCart,
  stone_warmer: stoneWarmer,
  gong,
  singing_bowls: singingBowls,
  sound_mat: soundMat,
  reiki_altar: reikiAltar,
  crystal_grid: crystalGrid,
  lounger,
  needle_cabinet: needleCabinet,
  moxa_burner: moxaBurner,
  stretch_rack: stretchRack,
  consult_desk: consultDesk,
  cabinet,
  coffee_machine: coffeeMachine,
  pool_table: poolTable,
  staff_fridge: staffFridge,
  toilet,
  sink,
  shop_counter: shopCounter,
  snack_machine: snackMachine,
  magazine_rack: magazineRack,
  fire_extinguisher: fireExtinguisher,
  whiteboard,
  study_desk: studyDesk,
  bookcase,
} as const;

/** The equipment built over what the game's own model of it lays on a guest or sets moving. */
export const OVER_PLAIN = {
  acu_table: acuTable,
  reiki_table: reikiTable,
  koi_pond: koiPond,
  fountain,
  aquarium,
} as const;
