// The grounds round the building drawn Full, whatever its setting: beds of shrubs and flowers along the walls you can see
// over, and a street with curbs, drains and cars that go by.

import * as THREE from 'three';

import { type Rect, ROAD_Y } from '../../core/data';
import { type Footprint, inFootprint, inRect } from '../../core/footprint';
import { CHROME, cyl, mat, put, soft, sph } from '../models/parts';
import type { SETTINGS } from '../setting';
import { hash, OUTER_T } from '../shared';
import { signSpot } from '../sign';
import { bake, joint } from './bake';
import { crownOf, grassClump } from './foliage';
import { copies, type Copy, moves } from './instances';
import { BLOSSOM, LONG_GRASS, SHRUB } from './seasons';
import { capsule, rbox } from './shapes';

const SHRUBS = [0x4f9a4e, 0x6fb052, 0x3f8453, 0x8abf5c] as const;
const BLOOMS = [0xf6a6bb, 0xfff1d0, 0xf5c24b, 0xb79be6, 0xf07f6a] as const;

/** Low beds of shrubs and flowers along the foot of the building's south and east walls, clear of every way in. */
export function buildBeds(fp: Footprint, clear: readonly Rect[], setting: keyof typeof SETTINGS): THREE.Group {
  const g = new THREE.Group();
  g.name = 'beds';
  const shrubs: Copy[] = [];
  const blooms: Copy[] = [];
  const grass: Copy[] = [];
  const snow = setting === 'mountain';
  const stone = mat(snow ? 0xc9d2da : 0xd6cbb8, 0.85);
  const soil = mat(snow ? 0xeaf1f6 : 0x6a4d37, 0.95);
  const sign = signSpot(fp);
  /** Whether a tile beside the wall is free for a bed. */
  const free = (x: number, y: number) =>
    !inFootprint(fp, x, y) &&
    !clear.some((r) => inRect(r, x, y)) &&
    !fp.entrances.some((e) => Math.abs(e.x + 1 - (x + 0.5)) < 3 && Math.abs(e.y - y) < 4) &&
    Math.hypot(sign.x - x - 0.5, sign.z - y - 0.5) > 2.4;
  const { x0, x1, y0, y1 } = fp.bounds;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (!inFootprint(fp, x, y)) continue;
      for (const [dx, dy] of [
        [0, 1],
        [1, 0],
      ] as const) {
        const [bx, by] = [x + dx, y + dy];
        if (!free(bx, by)) continue;
        const off = OUTER_T + 0.36;
        const [cx, cz] = dx ? [x + 1 + off, y + 0.5] : [x + 0.5, y + 1 + off];
        const [lx, lz] = dx ? [0.6, 1.0] : [1.0, 0.6];
        put(g, rbox(lx, 0.1, lz, 0.03), stone, cx, 0.05, cz);
        put(g, rbox(lx - (dx ? 0.14 : 0), 0.06, lz - (dy ? 0.14 : 0), 0.02), soil, cx, 0.085, cz).castShadow = false;
        for (let i = 0; i < 3; i++) {
          const n = bx * 31 + by * 17 + i;
          const along = (i - 1) * 0.33 + (hash(n, 1) - 0.5) * 0.12;
          const across = (hash(n, 2) - 0.5) * 0.16;
          const [px, pz] = dx ? [cx + across, cz + along] : [cx + along, cz + across];
          const kind = hash(n, 3);
          if (kind < 0.62) {
            const r = 0.17 + 0.09 * hash(n, 4);
            shrubs.push({
              x: px,
              y: 0.12 + r * 0.6,
              z: pz,
              sx: r,
              sy: r * 0.92,
              sz: r,
              ry: n,
              color: snow ? 0x5c8a78 : (SHRUBS[Math.floor(hash(n, 5) * SHRUBS.length)] ?? SHRUBS[0]),
            });
            if (!snow && kind < 0.34)
              for (let f = 0; f < 5; f++) {
                const a = f * 1.9 + n;
                blooms.push({
                  x: px + Math.cos(a) * r * 0.72,
                  y: 0.14 + r * (1.05 + 0.3 * hash(n, f)),
                  z: pz + Math.sin(a) * r * 0.72,
                  sx: 0.036,
                  color: BLOOMS[Math.floor(hash(n, 6) * BLOOMS.length)] ?? BLOOMS[0],
                });
              }
          } else grass.push({ x: px, y: 0.1, z: pz, sx: 0.95, ry: n, color: snow ? 0xc8d6c0 : 0xa8c765 });
        }
      }
    }
  if (shrubs.length) g.add(copies(crownOf(9, 7, 11), SHRUB, shrubs));
  if (blooms.length) g.add(copies(sph(1, 5), BLOSSOM, blooms, false));
  if (grass.length) g.add(copies(grassClump(2), LONG_GRASS, grass, false));
  return bake(g);
}

/** A car: a rounded toy of one, with its lights, glass and wheels, facing along x. */
function car(color: number, tall: boolean, boards: boolean): { root: THREE.Group; wheels: THREE.Object3D[] } {
  const root = new THREE.Group();
  const paint = mat(color, 0.28);
  const glass = mat(0x24323d, 0.12);
  put(root, rbox(1.5, 0.3, 0.68, 0.12), paint, 0, 0.32, 0);
  put(root, rbox(1.52, 0.08, 0.62, 0.035), mat(0x2b3038, 0.6), 0, 0.19, 0);
  if (tall) {
    put(root, rbox(1.1, 0.42, 0.62, 0.1), paint, -0.12, 0.62, 0);
    put(root, rbox(1.12, 0.2, 0.58, 0.05), glass, -0.12, 0.66, 0);
    put(root, rbox(0.9, 0.2, 0.635, 0.05), glass, -0.12, 0.66, 0);
    for (const z of [-0.2, 0, 0.2])
      put(root, capsule(0.016, 0.72), mat(CHROME, 0.3), -0.12, 0.86, z).rotation.z = Math.PI / 2;
    if (boards) {
      const board = put(root, sph(0.5, 20), mat(0xfbe3a0, 0.35), -0.1, 0.92, 0.05);
      board.scale.set(1.35, 0.06, 0.3);
    }
  } else {
    put(root, rbox(0.8, 0.3, 0.58, 0.13), glass, -0.08, 0.56, 0);
    put(root, rbox(0.6, 0.09, 0.56, 0.04), paint, -0.08, 0.7, 0);
  }
  for (const z of [-0.22, 0.22]) {
    for (const lamp of [
      put(root, sph(0.065, 10), mat(0xfff2cf, 0.3, 1.5), 0.73, 0.35, z),
      put(root, sph(0.05, 10), mat(0xe5383b, 0.3, 0.9), -0.74, 0.36, z),
    ]) {
      lamp.scale.x = 0.5;
      lamp.castShadow = false;
    }
  }
  put(root, capsule(0.03, 0.5), mat(CHROME, 0.25), 0.76, 0.22, 0).rotation.x = Math.PI / 2;
  put(root, capsule(0.03, 0.5), mat(CHROME, 0.25), -0.76, 0.22, 0).rotation.x = Math.PI / 2;
  const wheels: THREE.Object3D[] = [];
  for (const x of [-0.46, 0.46]) {
    const axle = joint(new THREE.Group());
    for (const z of [-0.31, 0.31]) {
      const tire = put(axle, cyl(0.15, 0.15, 0.12, 20), mat(0x23262c, 0.8), 0, 0, z);
      tire.rotation.x = Math.PI / 2;
      // its shadow would fall inside the car's
      tire.castShadow = false;
      put(axle, cyl(0.08, 0.08, 0.13, 14), mat(CHROME, 0.3), 0, 0, z).rotation.x = Math.PI / 2;
      put(axle, soft(0.1, 0.03, 0.135), mat(0x8b939d, 0.4), 0, 0, z);
    }
    axle.position.set(x, 0.15, 0);
    root.add(axle);
    wheels.push(axle);
  }
  return { root, wheels };
}

/** Cars by lane: their paint, whether they are a tall one, their speed in tiles a second and how far along they start. */
const CARS = [
  { color: 0xe8604c, tall: false, lane: 1, speed: 2.3, from: 6 },
  { color: 0x3f9fb5, tall: true, lane: 1, speed: 2.3, from: 36 },
  { color: 0xf3c14d, tall: false, lane: 0, speed: 2.7, from: 20 },
  { color: 0xf4efe4, tall: true, lane: 0, speed: 2.7, from: 52 },
] as const;

/** The street along the front: curbs either side, drains, a mailbox and a hydrant, and cars going by. */
export function buildStreet(fp: Footprint, width: number, setting: keyof typeof SETTINGS): THREE.Group {
  const g = new THREE.Group();
  g.name = 'street';
  const curb = mat(0xcfc8ba, 0.85);
  const reach = 30;
  const [near, far] = [ROAD_Y[0], ROAD_Y[1] + 1];
  for (const z of [near - 0.07, far + 0.07]) {
    const dip = z < far ? [fp.door[0] - 0.6, fp.door[1] + 1.6] : [-reach, -reach];
    for (let x = -reach; x < width + reach; x += 2) {
      const mid = x + 1;
      const low = mid > (dip[0] ?? 0) && mid < (dip[1] ?? 0);
      put(g, rbox(1.985, low ? 0.035 : 0.09, 0.15, 0.03), curb, mid, low ? 0.014 : 0.04, z).receiveShadow = true;
    }
  }
  const iron = mat(0x343a42, 0.6);
  for (let x = 3; x < width; x += 11) {
    put(g, rbox(0.5, 0.012, 0.2, 0.004), iron, x, 0.006, near + 0.14).castShadow = false;
    for (let i = 0; i < 5; i++)
      put(g, rbox(0.04, 0.014, 0.15, 0.004), mat(0x14171b, 0.9), x - 0.18 + i * 0.09, 0.009, near + 0.14).castShadow =
        false;
  }
  put(g, cyl(0.42, 0.42, 0.012, 28), iron, width * 0.62, 0.006, near + 1.45).castShadow = false;
  // on the pavement: a hydrant and a mailbox
  const red = mat(0xd9483b, 0.4);
  const hx = fp.door[1] + 7.4;
  put(g, cyl(0.09, 0.11, 0.3, 16), red, hx, 0.17, near - 0.32);
  put(g, sph(0.09, 16), red, hx, 0.33, near - 0.32);
  put(g, cyl(0.13, 0.13, 0.04, 16), red, hx, 0.04, near - 0.32);
  put(g, capsule(0.035, 0.18), red, hx, 0.24, near - 0.32).rotation.z = Math.PI / 2;
  const blue = mat(0x33639b, 0.42);
  const bx = fp.door[0] - 7.6;
  put(g, rbox(0.34, 0.42, 0.3, 0.05), blue, bx, 0.36, near - 0.34);
  put(g, cyl(0.17, 0.17, 0.3, 24), blue, bx, 0.57, near - 0.34).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) put(g, rbox(0.05, 0.16, 0.26, 0.015), iron, bx + s * 0.13, 0.08, near - 0.34);
  put(g, rbox(0.2, 0.02, 0.02, 0.006), mat(0xf4efe4, 0.5), bx, 0.55, near - 0.185);
  // the mountain road is under snow
  if (setting === 'mountain') return bake(g);
  const run = width + reach * 2;
  for (const c of CARS) {
    const { root, wheels } = car(setting === 'downtown' && !c.tall ? 0xf2b632 : c.color, c.tall, setting === 'seaside');
    const way = c.lane === 1 ? 1 : -1;
    root.rotation.y = way > 0 ? 0 : Math.PI;
    root.position.set(0, 0, c.lane === 1 ? far - 0.5 : near + 0.5);
    moves(root, (t) => {
      const gone = (((c.from + t * c.speed) % run) + run) % run;
      root.position.x = way > 0 ? gone - reach : width + reach - gone;
      root.position.y = Math.sin(t * 9 + c.from) * 0.004;
      for (const w of wheels) w.rotation.z = -(t * c.speed) / 0.15;
    });
    g.add(root);
  }
  return bake(g);
}
