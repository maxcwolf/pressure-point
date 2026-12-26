// Downtown's office blocks drawn Full: walls with a window in every bay, some of them lit, a glazed ground floor
// under awnings, a cornice, and roofs with the clutter roofs have. All the blocks' windows are one draw, and so are
// their frames, their awnings and what stands on their roofs.

import * as THREE from 'three';

import { owned } from '../disposal';
import { type Block, STOREY } from '../models/downtown';
import { cyl, mat, put } from '../models/parts';
import { hash } from '../shared';
import { bake } from './bake';
import { copies, type Copy } from './instances';
import { rbox } from './shapes';

const WALLS = [0xc9785a, 0xe3d0ab, 0xa9b7bd, 0xd9a07c, 0x8f9fa8, 0xe9ddc6] as const;
const AWNINGS = [0xd9483b, 0x2f7f74, 0xe8a93a, 0x3b5f8a, 0xb5567a] as const;

/** The office blocks, with their windows, shopfronts and roofs. */
export function buildTowers(blocks: readonly Block[]): THREE.Group {
  const g = new THREE.Group();
  const frames: Copy[] = [];
  const dark: Copy[] = [];
  const lit: Copy[] = [];
  const awnings: Copy[] = [];
  const pale = mat(0xf1e9da, 0.6);
  const roof = mat(0x8d8a86, 0.95);
  const metal = mat(0xb9bfc4, 0.45);
  for (const b of blocks) {
    const h = b.floors * STOREY;
    const wall = mat(WALLS[b.seed % WALLS.length] ?? WALLS[0], 0.85);
    put(g, rbox(b.w, h, b.d, 0.05), wall, b.x, h / 2, b.z);
    put(g, rbox(b.w + 0.1, 0.16, b.d + 0.1, 0.04), pale, b.x, STOREY * 1.02, b.z);
    put(g, rbox(b.w + 0.24, 0.2, b.d + 0.24, 0.05), pale, b.x, h, b.z);
    put(g, rbox(b.w - 0.2, 0.06, b.d - 0.2, 0.02), roof, b.x, h + 0.1, b.z);
    for (const [along, wide, deep] of [
      [true, b.w, b.d],
      [false, b.d, b.w],
    ] as const)
      for (const way of [-1, 1]) {
        const bays = Math.max(2, Math.round((wide - 0.3) / 0.95));
        const step = (wide - 0.3) / bays;
        const ry = along ? 0 : Math.PI / 2;
        for (let i = 0; i < bays; i++) {
          const t = (i - (bays - 1) / 2) * step;
          /** A spot on this face, so far along it and out from it. */
          const on = (out: number) => {
            const across = way * (deep / 2 + out);
            return along ? { x: b.x + t, z: b.z + across } : { x: b.x + across, z: b.z + t };
          };
          for (let f = 0; f < b.floors; f++) {
            const n = b.seed * 131 + f * 17 + i * 5 + (along ? 1 : 0) + way;
            const y = f ? f * STOREY + 0.72 : 0.56;
            const [sx, sy] = f ? [step * 0.62, 0.74] : [step * 0.86, 0.86];
            frames.push({ ...on(0.012), y, sx: sx + 0.1, sy: sy + 0.1, sz: 0.06, ry });
            (hash(n, 3) < 0.3 ? lit : dark).push({
              ...on(0.03),
              y,
              sx,
              sy,
              sz: 0.05,
              ry,
              color: hash(n, 4) < 0.5 ? 0xffffff : 0xdfe8ee,
            });
            if (f) frames.push({ ...on(0.05), y: y - sy / 2 - 0.05, sx: sx + 0.2, sy: 0.06, sz: 0.14, ry });
          }
          if (b.seed % 4 !== 1)
            awnings.push({
              ...on(0.2),
              y: 1.12,
              sx: step * 0.93,
              sy: 0.05,
              sz: 0.5,
              ry: along ? (way > 0 ? 0 : Math.PI) : (way * Math.PI) / 2,
              rx: 0.42,
              color: i % 2 ? 0xfaf3e4 : (AWNINGS[b.seed % AWNINGS.length] ?? AWNINGS[0]),
            });
        }
      }
    // up on the roof: air conditioning, a stair's hut, a vent or two, and here and there a water tank
    const [rx, rz] = [b.w / 2 - 0.9, b.d / 2 - 0.9];
    for (let i = 0; i < 3; i++) {
      const [x, z] = [b.x + (hash(b.seed, i + 20) * 2 - 1) * rx, b.z + (hash(b.seed, i + 30) * 2 - 1) * rz];
      if (i === 0) {
        put(g, rbox(0.95, 0.5, 0.7, 0.05), metal, x, h + 0.36, z);
        put(g, cyl(0.24, 0.24, 0.04, 20), mat(0x4a5057, 0.7), x - 0.18, h + 0.63, z);
      } else put(g, cyl(0.1, 0.12, 0.4, 12), metal, x, h + 0.3, z);
    }
    if (b.seed % 3 === 0) {
      const [x, z] = [b.x - rx * 0.6, b.z + rz * 0.5];
      for (const a of [-0.3, 0.3])
        for (const c of [-0.3, 0.3]) put(g, cyl(0.035, 0.035, 0.7, 6), mat(0x4a4038), x + a, h + 0.4, z + c);
      put(g, cyl(0.5, 0.5, 0.85, 20), mat(0x9c6b45, 0.85), x, h + 1.1, z);
      put(g, cyl(0.04, 0.58, 0.36, 20), mat(0x5b6168, 0.6), x, h + 1.7, z);
    } else put(g, rbox(1.1, 0.8, 0.9, 0.04), wall, b.x + rx * 0.4, h + 0.5, b.z - rz * 0.4);
  }
  // plain boxes: there are thousands of them, all seen from far off
  const pane = owned(new THREE.BoxGeometry(1, 1, 1));
  g.add(copies(pane, pale, frames, false), copies(pane, mat(0x35566b, 0.14), dark, false));
  g.add(copies(pane, mat(0xffd693, 0.3, 0.75), lit, false), copies(pane, mat(0xffffff, 0.8), awnings));
  return bake(g);
}
