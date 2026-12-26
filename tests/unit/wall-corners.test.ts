// Where walls meet. Two faces of different colors lying in one plane flicker between the two as the camera moves, so
// no two boxes of the walls may show the camera such a pair, whichever way it is turned, wherever the doors and
// windows are, and whatever rooms stand side by side.

import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { SANDBOX_PLOT } from '../../src/core/data';
import { footprintOf, inFootprint } from '../../src/core/footprint';
import { windowsInto } from '../../src/core/resize';
import type { Room, WallSpot } from '../../src/core/state/types';
import { paperUVs } from '../../src/render/decor-paint';
import { roomShape, walledBeyondDoor } from '../../src/render/room-walls';
import { nearSides, type Turn } from '../../src/render/turn';

/** The sandbox's building, as it starts: from 3,3 to 27,17. */
const BUILDING = footprintOf(SANDBOX_PLOT);
const TURNS: readonly Turn[] = [0, 1, 2, 3];

type Rect = readonly [x: number, y: number, w: number, h: number];
type Point = [number, number, number];

/** Every tile of wall round a room. */
function wallsOf([x, y, w, h]: Rect): WallSpot[] {
  const out: WallSpot[] = [];
  for (let i = 0; i < w; i++) out.push({ x: x + i, y, dx: 0, dy: -1 }, { x: x + i, y: y + h - 1, dx: 0, dy: 1 });
  for (let i = 0; i < h; i++) out.push({ x, y: y + i, dx: -1, dy: 0 }, { x: x + w - 1, y: y + i, dx: 1, dy: 0 });
  return out;
}

/** Whether two stretches of wall are the same one. */
const same = (a: WallSpot, b: WallSpot) => a.x === b.x && a.y === b.y && a.dx === b.dx && a.dy === b.dy;

/** Whether a tile is inside a room. */
const within = ([x, y, w, h]: Rect, tx: number, ty: number) => tx >= x && ty >= y && tx < x + w && ty < y + h;

/** Where a room's door may go: onto the corridor, not outdoors nor into the room next door. */
const doorsOf = (r: Rect, others: readonly Rect[] = []) =>
  wallsOf(r).filter(({ x, y, dx, dy }) => {
    const [ox, oy] = [x + dx, y + dy];
    return inFootprint(BUILDING, ox, oy) && !others.some((o) => within(o, ox, oy));
  });

/** A finished room. */
const room = (id: number, [x, y, w, h]: Rect, door: WallSpot, windows: WallSpot[] = []): Room => ({
  id,
  type: 'staffroom',
  x,
  y,
  w,
  h,
  door,
  windows,
  done: true,
  priority: false,
  vibes: 0,
  claimedBy: 0,
});

/** A box of the walls: its corners, what color it is, and whether it hides what is behind it. */
interface Block {
  lo: Point;
  hi: Point;
  paint: string;
  solid: boolean;
}

/** Every box of these rooms' walls, seen from a turn. Each room has a trim and a paint of its own. */
const blocksOf = (rooms: readonly Room[], turn: Turn): Block[] =>
  rooms.flatMap((r) => {
    const walled = walledBeyondDoor(r, (x, y) => rooms.some((o) => o !== r && within([o.x, o.y, o.w, o.h], x, y)));
    const { boxes } = roomShape(r, BUILDING, nearSides(turn), walled, windowsInto(r, rooms));
    return boxes.map((b): Block => {
      const [c, d] = [b.fixed - b.thick / 2, b.fixed + b.thick / 2];
      const [x0, x1, z0, z1] = b.horizontal ? [b.a, b.b, c, d] : [c, d, b.a, b.b];
      const own = b.material === 'trim' || b.material === 'wall';
      return {
        lo: [x0, b.y0, z0],
        hi: [x1, b.y0 + b.h, z1],
        paint: own ? `${b.material} of room ${r.id}` : b.material,
        solid: b.material !== 'glass',
      };
    });
  });

/** How near two faces lie to be drawn as one plane, in tiles. */
const LEVEL = 0.004;
/** How finely an overlap is looked over for the part of it that shows, and how big a part is too small to see. */
const LOOKS = 12;
const SPECK = 1e-4;

/** How much of a patch at `at` along an axis shows, rather than being buried in another box, in square tiles. */
function showing(blocks: readonly Block[], axis: 0 | 1 | 2, at: number, lo: Point, hi: Point): number {
  const [u, v] = ([0, 1, 2] as const).filter((a) => a !== axis) as [0 | 1 | 2, 0 | 1 | 2];
  const [w, h] = [hi[u] - lo[u], hi[v] - lo[v]];
  if (w <= 0 || h <= 0 || w * h < SPECK) return 0;
  // only the boxes that reach the patch can bury it
  const near = blocks.filter(
    (b) => b.solid && b.lo.every((c, a) => (a === axis ? c < at && b.hi[a] > at : c < hi[a]! && b.hi[a]! > lo[a]!)),
  );
  let seen = 0;
  for (let i = 0; i < LOOKS * LOOKS; i++) {
    const p: Point = [at, at, at];
    p[u] = lo[u] + (((i % LOOKS) + 0.5) / LOOKS) * w;
    p[v] = lo[v] + ((Math.floor(i / LOOKS) + 0.5) / LOOKS) * h;
    if (!near.some((b) => p.every((c, a) => c > b.lo[a]! && c < b.hi[a]!))) seen++;
  }
  return (seen / LOOKS ** 2) * w * h;
}

/** The pairs of colors that flicker somewhere in these rooms' walls, seen from a turn. */
function flickers(rooms: readonly Room[], turn: Turn): string[] {
  const blocks = blocksOf(rooms, turn);
  const near = nearSides(turn);
  /** The faces the camera sees: the tops, and the sides toward it. */
  const faces = [
    [0, near.east ? 1 : -1],
    [1, 1],
    [2, near.south ? 1 : -1],
  ] as const;
  const out: string[] = [];
  blocks.forEach((p, i) => {
    for (const q of blocks.slice(i + 1)) {
      if (p.paint === q.paint) continue;
      const lo = p.lo.map((c, a) => Math.max(c, q.lo[a]!)) as Point;
      const hi = p.hi.map((c, a) => Math.min(c, q.hi[a]!)) as Point;
      for (const [axis, way] of faces) {
        const [m, n] = way > 0 ? [p.hi[axis], q.hi[axis]] : [p.lo[axis], q.lo[axis]];
        if (Math.abs(m - n) > LEVEL) continue;
        const over = (way > 0 ? Math.max(m, n) : Math.min(m, n)) + way * 0.003;
        if (showing(blocks, axis, over, lo, hi) >= SPECK)
          out.push(`${p.paint} and ${q.paint} at ${lo.map((c) => c.toFixed(2)).join()}`);
      }
    }
  });
  return out;
}

/** Every flicker in these rooms' walls, from every side. */
const allFlickers = (rooms: readonly Room[]) => TURNS.flatMap((turn) => flickers(rooms, turn));

describe('where walls meet', () => {
  const MIDDLE: Rect = [10, 8, 3, 3];

  it('nothing flickers, wherever the door and a window are', () => {
    for (const door of doorsOf(MIDDLE)) {
      expect(allFlickers([room(1, MIDDLE, door)]), JSON.stringify(door)).toEqual([]);
      for (const window of wallsOf(MIDDLE)) {
        if (same(window, door)) continue;
        const where = JSON.stringify({ door, window });
        expect(allFlickers([room(1, MIDDLE, door, [window])]), where).toEqual([]);
      }
    }
  });

  it("nothing flickers against the building's outer walls", () => {
    for (const [x, y] of [
      [3, 3],
      [25, 3],
      [3, 15],
      [25, 15],
      [10, 3],
      [10, 15],
      [3, 8],
      [25, 8],
    ] as const) {
      const at: Rect = [x, y, 3, 3];
      for (const door of doorsOf(at))
        expect(allFlickers([room(1, at, door)]), JSON.stringify({ x, y, door })).toEqual([]);
    }
  });

  it('nothing flickers between rooms side by side, back to back or corner to corner', () => {
    const beside: Rect[] = [
      [13, 8, 3, 3],
      [13, 9, 3, 3],
      [10, 11, 3, 3],
      [11, 11, 3, 3],
      [13, 11, 3, 3],
      [7, 11, 3, 3],
    ];
    for (const other of beside)
      for (const a of doorsOf(MIDDLE, [other]))
        for (const b of doorsOf(other, [MIDDLE]))
          expect(allFlickers([room(1, MIDDLE, a), room(2, other, b)]), JSON.stringify({ other, a, b })).toEqual([]);
  });

  it('nothing flickers in a jumble of rooms, with windows into each other and doors anywhere', () => {
    let seed = 7;
    /** The next of a run of numbers from 0 to 1, the same every time. */
    const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
    /** A whole number from one up to, but not, another. */
    const whole = (from: number, to: number) => from + Math.floor(next() * (to - from));
    for (let n = 0; n < 400; n++) {
      const rects: Rect[] = [];
      for (let tries = 0; tries < 12; tries++) {
        const [x, y, w, h]: Rect = [whole(3, 12), whole(3, 12), whole(2, 5), whole(2, 5)];
        const clear = rects.every((o) => x >= o[0] + o[2] || o[0] >= x + w || y >= o[1] + o[3] || o[1] >= y + h);
        if (clear) rects.push([x, y, w, h]);
      }
      const rooms = rects.flatMap((r, i) => {
        const doors = doorsOf(
          r,
          rects.filter((o) => o !== r),
        );
        const door = doors[whole(0, doors.length)];
        return door
          ? [
              room(
                i + 1,
                r,
                door,
                wallsOf(r).filter((w) => next() < 0.25 && !same(w, door)),
              ),
            ]
          : [];
      });
      expect(allFlickers(rooms), JSON.stringify(rooms)).toEqual([]);
    }
  });
});

describe('wallpaper', () => {
  /** The paper's coordinates at each corner of a box's faces toward x, by where the corner is. */
  function paperAt(w: number, h: number, d: number, x: number, y: number, z: number) {
    const geo = new THREE.BoxGeometry(w, h, d);
    paperUVs(geo, x, y, z);
    const [pos, facing, uv] = ['position', 'normal', 'uv'].map((name) => geo.getAttribute(name)) as [
      THREE.BufferAttribute,
      THREE.BufferAttribute,
      THREE.BufferAttribute,
    ];
    return Array.from({ length: pos.count }, (_, i) => i)
      .filter((i) => facing.getX(i) > 0.5)
      .map((i) => ({ z: pos.getZ(i) + z, y: pos.getY(i) + y, u: uv.getX(i), v: uv.getY(i) }));
  }

  it('is the same on the end of a wall as on the wall it meets', () => {
    // a wall along x ending at the corner, and the wall along z there, their faces toward x level
    const end = paperAt(3, 0.3, 0.12, 11.5, 0.15, 10.94);
    const face = paperAt(0.12, 0.3, 3, 12.94, 0.15, 9.5);
    for (const { z, y, u, v } of [...end, ...face]) {
      expect(u).toBeCloseTo(z);
      expect(v).toBeCloseTo(y / 1.25);
    }
  });
});
