// What several items are made of: shapes turned on a lathe, brass, bottles, folded towels, a cart, a desk chair and the
// padded table that guests lie on.

import * as THREE from 'three';

import { bevel, cached, capsule, CHROME, CREAM, cyl, DARK, mat, put, rbox, sph, WOOD } from '../parts';

/** Polished brass: hinges, rims, feet and handles. */
export const BRASS = 0xc79a4c;

/** The center's own teal. */
export const TEAL = 0x2fa8a0;

/** The four corners of a thing with one of something at each, as (left or right, back or front). */
export const CORNERS = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

/** Whether an outline runs foot to rim up its outside, which way round its faces look outward. */
function footToRim(outline: readonly (readonly [number, number])[]) {
  const last = outline.at(-1)?.[1] ?? 0;
  const round = [...outline, [0, last], [0, outline[0]?.[1] ?? 0]] as const;
  return (
    round.reduce((area, [x, y], i) => {
      const [nx, ny] = round[(i + 1) % round.length] ?? [0, 0];
      return area + x * ny - nx * y;
    }, 0) >= 0
  );
}

/** A shape turned on a lathe from its outline, as (across, up) pairs, given either way along. */
export const lathe = (key: string, outline: readonly (readonly [number, number])[], seg = 28) =>
  cached(`lathe|${key}`, () => {
    const up = footToRim(outline) ? outline : [...outline].reverse();
    const smooth = new THREE.SplineCurve(up.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(outline.length * 5);
    return new THREE.LatheGeometry(
      smooth.map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)),
      seg,
    );
  });

/** A turned bottle: a shouldered body, a neck and a stopper, with a paper label round it. */
export function bottle(g: THREE.Group, x: number, y: number, z: number, color: number, size = 1, cork: number = WOOD) {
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
export function towels(
  g: THREE.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  colors: readonly number[],
) {
  colors.forEach((c, i) => {
    put(g, rbox(w, 0.042, d, 0.02), mat(c, 0.92), x, y + 0.022 + i * 0.05, z);
    put(g, bevel(w - 0.012, 0.016, d - 0.004, 0.008), mat(c, 0.92), x, y + 0.047 + i * 0.05, z + 0.008);
  });
}

/** A caster: a wheel in a fork. */
function caster(g: THREE.Group, x: number, z: number) {
  put(g, cyl(0.045, 0.045, 0.028, 16), mat(DARK, 0.6), x, 0.045, z).rotation.z = Math.PI / 2;
  put(g, cyl(0.02, 0.02, 0.03, 12), mat(CHROME, 0.3), x, 0.045, z).rotation.z = Math.PI / 2;
  put(g, bevel(0.05, 0.03, 0.05, 0.01), mat(CHROME, 0.3), x, 0.098, z);
}

/** A cart on casters: tubular uprights, a push rail, and two trays with a raised lip. */
export function cart(g: THREE.Group, frame: THREE.Material, tray: THREE.Material, top: number) {
  for (const [sx, sz] of CORNERS) {
    caster(g, sx * 0.27, sz * 0.19);
    put(g, cyl(0.019, 0.019, top - 0.02, 12), frame, sx * 0.27, 0.1 + (top - 0.02) / 2, sz * 0.19);
    put(g, sph(0.026, 12), frame, sx * 0.27, top + 0.09, sz * 0.19);
  }
  for (const y of [0.3, top]) {
    put(g, bevel(0.62, 0.028, 0.46, 0.012), tray, 0, y, 0);
    for (const s of [-1, 1]) {
      put(g, bevel(0.62, 0.05, 0.016, 0.007), tray, 0, y + 0.03, s * 0.222);
      put(g, bevel(0.016, 0.05, 0.44, 0.007), tray, s * 0.302, y + 0.03, 0);
    }
  }
  for (const s of [-1, 1]) put(g, capsule(0.015, 0.09), frame, 0.33, top + 0.09, s * 0.16).rotation.z = Math.PI / 2;
  put(g, capsule(0.019, 0.32), mat(WOOD, 0.45), 0.375, top + 0.09, 0).rotation.x = Math.PI / 2;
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
  for (let i = 0; i < 6; i++) put(g, bevel(0.62, 0.025, 0.14, 0.01), mat(WOOD, 0.5), 0, 0.17, -0.42 + i * 0.21);
  for (const [z, c] of [
    [0.36, 0xf6efe2],
    [-0.12, cloth],
  ] as const) {
    put(g, rbox(0.42, 0.075, 0.3, 0.035), mat(c, 0.92), 0, 0.225, z);
    put(g, rbox(0.4, 0.07, 0.28, 0.033), mat(0xfbf6ec, 0.92), 0, 0.295, z);
  }
  put(g, rbox(0.77, 0.13, 1.58, 0.062), mat(CREAM, 0.72), 0, 0.585, 0.1);
  // piping round the top, and a rolled bolster at the foot
  put(g, bevel(0.785, 0.02, 1.595, 0.01), mat(frame, 0.5), 0, 0.6, 0.1);
}

/** A swivel chair on five casters, with a shaped back and arms. Its seat is where the plain one's is. */
export function deskChair(g: THREE.Group, x: number, z: number, back: number, color: number) {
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
  put(g, bevel(0.07, 0.3, 0.025, 0.01), metal, x, 0.48, z + back * 0.27);
  put(g, rbox(0.44, 0.42, 0.085, 0.042), cloth, x, 0.7, z + back * 0.23).rotation.x = back * 0.08;
  put(g, bevel(0.36, 0.014, 0.092, 0.006), mat(0xf4ecdc, 0.8), x, 0.79, z + back * 0.226).rotation.x = back * 0.08;
}
