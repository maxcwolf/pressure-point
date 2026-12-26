// The floor: one texture painted from the tile grid, with each room's flooring, as chosen or its own, the corridor,
// paving and road, and the open ground: a lawn, sand or snow, or a plaza's slabs with gravel lots for sale among them.
// Drawn Full, the open ground wears the same pattern as the ground past the lot (`ground.ts`), on one even color so no
// tile shows, a soft shade is laid where walls and furniture stand (`grounding.ts`), and some rooms' floors are boards,
// carpet or tiles drawn by the floor's shader over a plain color (`floor-surface.ts`).

import * as THREE from 'three';

import { centerOf, H, ITEMS, ROAD_Y, ROOMS, type RoomType } from '../core/data';
import { plotAt } from '../core/land';
import type { Sim } from '../core/sim/sim';
import { noLongerFits } from '../core/sim/sketches';
import type { Sketch, WallSpot } from '../core/state/types';
import { must } from '../core/util';
import { itemDims, onWall, Z_CORRIDOR, Z_OUTSIDE } from '../core/world';
import { paintFloorTile } from './decor-paint';
import { FloorSurface, surfaceOfRoom } from './floor-surface';
import { fancy } from './fx';
import { paintGround } from './ground';
import { paintGroundShade } from './grounding';
import { type Setting, settingName, settingOf } from './setting';
import { hash } from './shared';

/** How many texture pixels a tile gets: enough to stay crisp fully zoomed in, and the widest lot under 4096 across. */
const TS = 64;
/** How much bigger a pixel measure is at this size than at the 48 pixels a tile once had, for the patterns' strokes. */
const K = TS / 48;
/** How many tiles of grain there are to choose from, so neighboring tiles do not show the same speckles. */
const GRAINS = 4;

/** Paint a tile of faint grain, light and dark specks over a few soft blotches, to lay over a plain floor's color. */
function paintGrain(seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = TS;
  canvas.height = TS;
  const ctx = must(canvas.getContext('2d'), '2D canvas');
  const img = ctx.createImageData(TS, TS);
  for (let i = 0; i < TS * TS; i++) {
    const x = i % TS;
    const y = Math.floor(i / TS);
    const n = hash(x + seed * 101, y - seed * 37);
    // a soft blotch, which wraps round the tile's edges so it never shows a seam
    const blotch = Math.sin(((x + seed * 13) / TS) * Math.PI * 2) * Math.cos(((y - seed * 7) / TS) * Math.PI * 4);
    const light = n > 0.5;
    const o = i * 4;
    const v = light ? 255 : 60;
    img.data[o] = v;
    img.data[o + 1] = v;
    img.data[o + 2] = light ? 245 : 40;
    img.data[o + 3] = Math.round((Math.abs(n - 0.5) * 0.09 + Math.max(0, blotch) * 0.025) * 255);
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Paint a room's own pattern over a tile of its plain floor, where its kind of room has one. Returns whether it did. */
function paintPattern(ctx: CanvasRenderingContext2D, type: RoomType, px: number, py: number, alt: boolean): boolean {
  if (type === 'acupuncture') {
    // woven mats
    ctx.strokeStyle = 'rgba(120,60,40,0.16)';
    ctx.lineWidth = K;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      if (alt) {
        ctx.moveTo(px + (i * TS) / 6, py);
        ctx.lineTo(px + (i * TS) / 6, py + TS);
      } else {
        ctx.moveTo(px, py + (i * TS) / 6);
        ctx.lineTo(px + TS, py + (i * TS) / 6);
      }
      ctx.stroke();
    }
  } else if (type === 'reiki') {
    // a faint circle on every other tile, like a field of cushions
    if (alt) {
      ctx.strokeStyle = 'rgba(122,90,168,0.18)';
      ctx.lineWidth = 1.5 * K;
      ctx.beginPath();
      ctx.arc(px + TS / 2, py + TS / 2, TS * 0.32, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (type === 'lodge') {
    // a woven rug pattern: a diamond on every other tile
    if (alt) {
      ctx.strokeStyle = 'rgba(122,74,42,0.22)';
      ctx.lineWidth = 1.5 * K;
      ctx.beginPath();
      ctx.moveTo(px + TS / 2, py + TS * 0.18);
      ctx.lineTo(px + TS * 0.82, py + TS / 2);
      ctx.lineTo(px + TS / 2, py + TS * 0.82);
      ctx.lineTo(px + TS * 0.18, py + TS / 2);
      ctx.closePath();
      ctx.stroke();
    }
  } else if (type === 'massage') {
    ctx.strokeStyle = 'rgba(90,55,20,0.18)';
    ctx.lineWidth = 1.5 * K;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(px, py + (i * TS) / 3);
      ctx.lineTo(px + TS, py + (i * TS) / 3);
      ctx.stroke();
    }
  } else if (type === 'restroom') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2 * K;
    ctx.strokeRect(px + K, py + K, TS / 2 - K, TS / 2 - K);
    ctx.strokeRect(px + TS / 2, py + TS / 2, TS / 2 - K, TS / 2 - K);
  } else return false;
  return true;
}

/**
 * Paint a tile of a plaza's paving: slabs two tiles long, each row set half a slab along from the last, each slab its
 * own shade, with a few pale flecks and a joint along its top and at its start.
 */
function paintPaving(ctx: CanvasRenderingContext2D, setting: Setting, px: number, py: number, x: number, y: number) {
  const starts = (x + y) % 2 === 0;
  const slab = starts ? x : x - 1;
  ctx.fillStyle = setting.tiles[hash(slab, y) > 0.5 ? 0 : 1];
  ctx.fillRect(px, py, TS, TS);
  ctx.fillStyle = setting.fleck;
  for (let i = 0; i < 5; i++)
    ctx.fillRect(px + hash(x + i, y) * (TS - 3 * K), py + hash(x, y + i * 3) * (TS - 3 * K), 2 * K, 2 * K);
  ctx.fillStyle = 'rgba(70,68,62,0.3)';
  ctx.fillRect(px, py, TS, 1.5 * K);
  if (starts) ctx.fillRect(px, py, 1.5 * K, TS);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(px, py + 1.5 * K, TS, K);
  if (starts) ctx.fillRect(px + 1.5 * K, py + 1.5 * K, K, TS - 1.5 * K);
}

/**
 * Paint a tile of an empty lot, land still for sale on a paved plaza: gravel, speckled light and dark, with a curb of
 * pale stone along each edge where the lot ends.
 */
function paintLot(
  ctx: CanvasRenderingContext2D,
  shades: readonly [string, string],
  px: number,
  py: number,
  x: number,
  y: number,
  /** Whether the tile beside this one, so far across and down, is in the same lot. */
  same: (dx: number, dy: number) => boolean,
) {
  ctx.fillStyle = shades[hash(x, y) > 0.5 ? 0 : 1];
  ctx.fillRect(px, py, TS, TS);
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(90,70,45,0.35)' : 'rgba(255,250,235,0.45)';
    ctx.fillRect(px + hash(x + i, y - i) * (TS - 2 * K), py + hash(x - i * 5, y + i) * (TS - 2 * K), 2 * K, 2 * K);
  }
  const c = 4 * K;
  ctx.fillStyle = '#dedad1';
  if (!same(0, -1)) ctx.fillRect(px, py, TS, c);
  if (!same(0, 1)) ctx.fillRect(px, py + TS - c, TS, c);
  if (!same(-1, 0)) ctx.fillRect(px, py, c, TS);
  if (!same(1, 0)) ctx.fillRect(px + TS - c, py, c, TS);
}

/** The orange the door of a sketch is marked in, as the door marker is while a door is placed. */
const SKETCH_DOOR = '#f08a4b';
/** The cream laid under a sketch's dashed outline, so it reads on any floor. */
const SKETCH_UNDER = '#fff8ea';
/** The amber a sketch is painted in, in place of its trim, once it no longer fits or its doorway is blocked. */
const SKETCH_UNFIT = 0xc98a1a;
/** The blue a window remembered by a sketch is marked in, on its stretch of edge. */
const SKETCH_WINDOW = '#4a9fe0';
/** The navy veil laid over the floor, under the sketches, while the Plans overlay is on, so they stand out. */
const PLANS_VEIL = 'rgba(36,56,74,0.18)';

/** Fill the stretch of a tile's edge that a wall spot is on, `d` deep and `m` in from each end. */
function edgeStretch(ctx: CanvasRenderingContext2D, spot: WallSpot, d: number, m: number) {
  const px = spot.x * TS;
  const py = spot.y * TS;
  if (spot.dy === -1) ctx.fillRect(px + m, py, TS - 2 * m, d);
  else if (spot.dy === 1) ctx.fillRect(px + m, py + TS - d, TS - 2 * m, d);
  else if (spot.dx === -1) ctx.fillRect(px, py + m, d, TS - 2 * m);
  else ctx.fillRect(px + TS - d, py + m, d, TS - 2 * m);
}

/**
 * Paint a room pencilled in over the floor: its trim, or amber if it no longer fits, as a faint wash with diagonal
 * hatching, a dashed outline in the same over a cream one, and its door as an orange stretch of its edge. One that
 * remembers a room shows where its furniture would stand, darker with a dashed edge, and its windows in blue.
 */
export function paintSketch(ctx: CanvasRenderingContext2D, sk: Sketch, unfit = false) {
  const [x0, y0, w, h] = [sk.x * TS, sk.y * TS, sk.w * TS, sk.h * TS];
  const c = unfit ? SKETCH_UNFIT : ROOMS[sk.type].trim;
  /** The sketch's color with an alpha from 0 to 1. */
  const tint = (alpha: number) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${alpha})`;
  ctx.save();
  ctx.fillStyle = tint(0.16);
  ctx.fillRect(x0, y0, w, h);
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  // the hatching, running down to the right a third of a tile apart
  ctx.strokeStyle = tint(0.55);
  ctx.lineWidth = 1.5 * K;
  ctx.beginPath();
  for (let d = -h; d < w; d += TS / 3) {
    ctx.moveTo(x0 + d, y0);
    ctx.lineTo(x0 + d + h, y0 + h);
  }
  ctx.stroke();
  // the floor furniture remembered: a darker wash over its footprint, edged in cream dashes
  for (const it of sk.layout?.items ?? []) {
    // furniture this version does not know is not drawn: the sketch shows amber, saying why
    if (!Object.hasOwn(ITEMS, it.type) || onWall(it.type)) continue;
    const [fw, fh] = itemDims(it.type, it.rot);
    const [ix, iy] = [(sk.x + it.x) * TS + 2 * K, (sk.y + it.y) * TS + 2 * K];
    ctx.fillStyle = tint(0.3);
    ctx.fillRect(ix, iy, fw * TS - 4 * K, fh * TS - 4 * K);
    ctx.strokeStyle = SKETCH_UNDER;
    ctx.lineWidth = 1.5 * K;
    ctx.setLineDash([5 * K, 4 * K]);
    ctx.strokeRect(ix, iy, fw * TS - 4 * K, fh * TS - 4 * K);
    ctx.setLineDash([]);
  }
  ctx.restore();
  // the outline, just inside the edge: cream, then the trim dashed over it
  const inset = 3 * K;
  /** Stroke the outline in one style. */
  const edge = (style: string, width: number, dash: number[]) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.strokeRect(x0 + inset, y0 + inset, w - 2 * inset, h - 2 * inset);
  };
  edge(SKETCH_UNDER, 4.5 * K, []);
  edge(tint(1), 3 * K, [9 * K, 6 * K]);
  ctx.setLineDash([]);
  // the windows remembered, each a blue stretch of the edge it is on
  ctx.fillStyle = SKETCH_WINDOW;
  for (const w of sk.layout?.windows ?? [])
    edgeStretch(ctx, { x: sk.x + w.x, y: sk.y + w.y, dx: w.dx, dy: w.dy }, 5 * K, 8 * K);
  // the door: the stretch of edge it is on, in orange
  ctx.fillStyle = SKETCH_DOOR;
  edgeStretch(ctx, sk.door, 5 * K, 6 * K);
}

export class Floor {
  /** Whether the Plans overlay's veil lies over the floor, under the sketches. */
  veiled = false;
  private canvas = document.createElement('canvas');
  private texture: THREE.CanvasTexture;
  private material: THREE.MeshStandardMaterial;
  /** What some rooms' floors are made of, drawn Full. */
  private surface: FloorSurface;
  /** Tiles of grain, made once, laid over the corridor and the rooms' plain floors. */
  private grains = Array.from({ length: GRAINS }, (_, i) => paintGrain(i + 1));

  constructor(
    scene: THREE.Scene,
    private sim: Sim,
  ) {
    const { w } = sim.world;
    this.canvas.width = w * TS;
    this.canvas.height = H * TS;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.material = new THREE.MeshStandardMaterial({ map: this.texture, roughness: 0.9 });
    this.surface = new FloorSurface(sim);
    this.surface.dress(this.material);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, H).rotateX(-Math.PI / 2), this.material);
    floor.position.set(w / 2, 0, H / 2);
    floor.receiveShadow = true;
    scene.add(floor);
  }

  /** Whether the floor has changed since its texture was last painted. */
  private stale = false;

  /**
   * Have the floor's texture repainted before the next frame that is drawn. Painting waits for that frame: a view
   * that draws none, as in the browser tests of behavior, paints nothing, and several changes between two frames are
   * painted once.
   */
  draw() {
    this.stale = true;
  }

  /** Have the floor's shader built again and the floor repainted, for a change of the Graphics setting. */
  restyle() {
    this.material.needsUpdate = true;
    this.draw();
  }

  /** Repaint the floor's texture if the floor has changed since it was last painted, for a frame about to be drawn. */
  ready() {
    if (!this.stale) return;
    this.stale = false;
    this.paint();
  }

  /** Repaint the floor texture. */
  private paint() {
    const ctx = must(this.canvas.getContext('2d'), '2D canvas');
    const world = this.sim.world;
    this.surface.note();
    const setting = settingOf(this.sim.s);
    const plots = centerOf(this.sim.s).plots;
    const { door } = world.building;
    /** Whether a road tile is on the crossing a paved plaza has from the path to the door over the street. */
    const crossing = (x: number) => setting.kind === 'paving' && x >= door[0] - 1 && x <= door[1] + 1;
    /** Lay a tile of grain over a tile at (px, py), a different one from its neighbors'. */
    const grain = (px: number, py: number, x: number, y: number) =>
      ctx.drawImage(must(this.grains[Math.floor(hash(x, y) * GRAINS) % GRAINS], 'grain'), px, py);
    /** Draw the faint grout between one tile and the next: a dark line along its top and left, a light one inside. */
    const grout = (px: number, py: number, dark: string) => {
      ctx.fillStyle = dark;
      ctx.fillRect(px, py, TS, 1.5);
      ctx.fillRect(px, py, 1.5, TS);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(px + 1.5, py + 1.5, TS - 1.5, 1);
      ctx.fillRect(px + 1.5, py + 1.5, 1, TS - 1.5);
    };
    // drawn Full, the open ground is one even color under the ground's pattern, as it is past the lot
    const full = fancy();
    const look = settingName(this.sim.s);
    /** The tiles of open ground, by their corners in pixels, for the ground's pattern to shade once all are painted. */
    const open: [number, number][] = [];
    for (let y = 0; y < world.h; y++) {
      for (let x = 0; x < world.w; x++) {
        const z = world.zoneAt(x, y);
        const px = x * TS;
        const py = y * TS;
        const alt = (x + y) % 2 === 0;
        if (z > 0) {
          const room = must(world.room(z), 'room for its floor');
          const def = ROOMS[room.type];
          // the shader draws boards, carpet and tiles, over one plain color
          const surface = surfaceOfRoom(room);
          ctx.fillStyle = def.floor[alt || surface ? 0 : 1];
          ctx.fillRect(px, py, TS, TS);
          // a decorated floor draws its own grain and joins; a plain one takes the grain, and grout unless patterned
          if (room.floor && room.floor !== 'standard') paintFloorTile(ctx, room.floor, px, py, TS, x, y);
          else if (!surface) {
            grain(px, py, x, y);
            if (!paintPattern(ctx, room.type, px, py, alt)) grout(px, py, 'rgba(110,90,60,0.1)');
          }
          if (!room.done) {
            ctx.fillStyle = 'rgba(80,160,255,0.45)';
            ctx.fillRect(px, py, TS, TS);
          }
        } else if (z === Z_CORRIDOR) {
          ctx.fillStyle = alt ? '#f3ead7' : '#e8dcc3';
          ctx.fillRect(px, py, TS, TS);
          grain(px, py, x, y);
          grout(px, py, 'rgba(120,100,70,0.2)');
        } else if (y >= ROAD_Y[0] && y <= ROAD_Y[1]) {
          ctx.fillStyle = '#5d646e';
          ctx.fillRect(px, py, TS, TS);
          if (crossing(x)) {
            // stripes running along the street, a pace apart, to walk across
            ctx.fillStyle = '#f2efe6';
            for (let b = 4 * K; b < TS - 4 * K; b += 16 * K) ctx.fillRect(px, py + b, TS, 8 * K);
          } else if (y === ROAD_Y[0] && x % 2 === 0) {
            ctx.fillStyle = '#f2e9c9';
            ctx.fillRect(px + 8 * K, py + TS - 3 * K, TS - 16 * K, 6 * K);
          }
        } else if (z === Z_OUTSIDE) {
          ctx.fillStyle = alt ? '#d9d2c3' : '#cfc7b6';
          ctx.fillRect(px, py, TS, TS);
          ctx.strokeStyle = 'rgba(90,80,60,0.2)';
          ctx.lineWidth = K;
          ctx.strokeRect(px + K / 2, py + K / 2, TS - K, TS - K);
        } else if (setting.plots && plotAt(plots, x, y)) {
          const lot = plotAt(plots, x, y);
          paintLot(ctx, setting.plots, px, py, x, y, (dx, dy) => plotAt(plots, x + dx, y + dy) === lot);
        } else if (setting.kind === 'paving') {
          paintPaving(ctx, setting, px, py, x, y);
          if (full) open.push([px, py]);
        } else if (full) {
          ctx.fillStyle = setting.tiles[0];
          ctx.fillRect(px, py, TS, TS);
          open.push([px, py]);
        } else {
          ctx.fillStyle = setting.tiles[hash(x, y) > 0.5 ? 0 : 1];
          ctx.fillRect(px, py, TS, TS);
          ctx.fillStyle = setting.fleck;
          for (let i = 0; i < 4; i++)
            ctx.fillRect(px + hash(x + i, y) * (TS - 4 * K), py + hash(x, y + i * 3) * (TS - 6 * K), 2 * K, 5 * K);
        }
      }
    }
    paintGround(ctx, look, open, TS);
    // the soft shade where walls and furniture stand, under the mat, the thresholds and the sketches
    paintGroundShade(ctx, this.sim, TS);
    // welcome mat
    const { front } = world.building;
    ctx.fillStyle = '#2fa8a0';
    ctx.fillRect(door[0] * TS + 10 * K, front * TS + 14 * K, door.length * TS - 20 * K, TS - 22 * K);
    ctx.fillStyle = '#fff8e8';
    ctx.font = `700 ${Math.round(15 * K)}px Fredoka, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NAMASTE', (door[0] + door.length / 2) * TS, front * TS + TS / 2 + 4 * K);
    // door thresholds
    for (const r of this.sim.s.rooms) {
      ctx.fillStyle = `#${ROOMS[r.type].trim.toString(16).padStart(6, '0')}`;
      const px = r.door.x * TS;
      const py = r.door.y * TS;
      const d = 9 * K;
      const m = 4 * K;
      if (r.door.dy === -1) ctx.fillRect(px + m, py, TS - 2 * m, d);
      else if (r.door.dy === 1) ctx.fillRect(px + m, py + TS - d, TS - 2 * m, d);
      else if (r.door.dx === -1) ctx.fillRect(px, py + m, d, TS - 2 * m);
      else ctx.fillRect(px + TS - d, py + m, d, TS - 2 * m);
    }
    // the Plans overlay dims everything else, so the sketches painted over it stand out
    if (this.veiled) {
      ctx.fillStyle = PLANS_VEIL;
      ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    // the rooms pencilled in, over whatever floor they are on, amber where they no longer fit
    for (const sk of this.sim.s.sketches) paintSketch(ctx, sk, noLongerFits(world, sk));
    this.texture.needsUpdate = true;
  }
}
