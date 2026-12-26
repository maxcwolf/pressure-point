// The light inside the building, drawn Full: a little light thrown back off the floor and round the walls, so a wall
// turned from the sun is not gray, and a soft pool round each item that gives light (a salt lamp, a fire, a screen, the
// lamp on a desk). There are no lamps but what the player has put there. It is worked out as a picture of the lot from
// above, four cells to a tile, whenever the building or what is in it changes, and every lit surface reads it as it is
// drawn (`indoor-shaders.ts`), so it costs no draw calls and nothing a lamp. three.js is handed it as a grid of light
// probes, which it gives to every lit material. In a power cut all of it goes out and the light is as `lighting.ts` has
// it. Drawn Plain there is none, and nothing is asked of the shaders.

import * as THREE from 'three';

import { type ItemType, ROOMS } from '../core/data';
import type { Sim } from '../core/sim/sim';
import { itemCenter } from '../core/world';
import { fancy } from './fx';
import { lightIndoors } from './indoor-shaders';
import type { Lights } from './lighting';

/** How many cells a tile the light is worked out in. */
export const CELLS = 4;

/** What the player can put down that gives light: its color, how bright it is and how far it reaches, in tiles. */
const LIT: Partial<Record<ItemType, readonly [color: number, power: number, reach: number]>> = {
  salt_lamp: [0xff7a2c, 1.5, 3.9],
  reiki_altar: [0xffa954, 1.2, 3.2],
  crystal_grid: [0xb18cff, 0.7, 2.6],
  moxa_burner: [0xff8240, 0.7, 2.3],
  stone_warmer: [0xff6a2c, 0.9, 2.4],
  aquarium: [0x49c4ff, 1.5, 3.8],
  snack_machine: [0xffe0a0, 1.0, 3.0],
  ember_bowl: [0xff7a30, 1.9, 4.0],
  fireplace: [0xff8436, 2.6, 5.4],
  mushroom_altar: [0x7fe0b0, 1.0, 3.0],
  fortune_teller: [0xb07aff, 1.3, 3.2],
  arcade_machine: [0x5fd8ff, 1.3, 3.2],
  kombucha_tap: [0xffc070, 0.7, 2.4],
  television: [0x86c4ff, 1.0, 3.2],
  coffee_machine: [0xffc890, 0.3, 1.6],
  posture_scanner: [0x62e0d0, 1.1, 3.0],
  geode: [0xb37cff, 2.0, 4.3],
  sweat_lodge: [0xff8a40, 1.2, 3.5],
  consult_desk: [0xffd7a0, 0.8, 2.7],
  reception_desk: [0xffd9a4, 1.2, 4.0],
  shop_counter: [0xffd7a0, 1.1, 3.2],
  fountain: [0x9fdcff, 0.6, 2.4],
};
/**
 * How much of a lamp's own color its light keeps, the rest going to white: at full strength the warm ones between them
 * turned whole rooms orange. And how bright a pool is against the figures above.
 */
const LAMP_COLOR = 0.3;
const LAMP_LIGHT = 0.4;

/** The light thrown back in a room before its floor colors it, and in the hall; how much color it keeps, and how bright it is. */
const ROOM_BOUNCE = [1.04, 0.95, 0.84] as const;
const HALL_BOUNCE = [1.06, 0.95, 0.82] as const;
const BOUNCE_COLOR = 0.2;
const BOUNCE_LIGHT = 0.64;

/** How much of the sun and of the sky's light is left indoors, to make room for the light thrown back. */
const SUN_INSIDE = 0.745;
const SKY_INSIDE = 0.78;
/** How much brighter the lamps look under storm clouds, as a share. */
const STORM_LAMPS = 0.8;

/** Three channels of light. */
type RGB = readonly [number, number, number];

/** How bright a light looks to the eye. */
const brightness = ([r, g, b]: RGB) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** A light with only a share of its color left, as bright as it was, times a level. */
function paler(c: RGB, color: number, level: number): RGB {
  const gray = brightness(c);
  const [r, g, b] = c.map((v) => (gray + (v - gray) * color) * level) as [number, number, number];
  return [r, g, b];
}

const scratch = new THREE.Color();
/** A color as light, its channels linear. */
const asLight = (hex: number | string): RGB => scratch.set(hex).toArray() as [number, number, number];

/** The light thrown back in a room, tinted a little by its floor. */
function bounceOf(floor: string): RGB {
  const c = asLight(floor);
  const lum = Math.max(0.05, brightness(c));
  const [r, g, b] = ROOM_BOUNCE;
  /** One channel, halfway to the floor's own color. */
  const toward = (base: number, v: number) => base * (0.5 + (0.5 * v) / lum);
  return paler([toward(r, c[0]), toward(g, c[1]), toward(b, c[2])], BOUNCE_COLOR, BOUNCE_LIGHT);
}

/**
 * The light indoors as a picture of the lot from above, `w` by `h` cells of four channels each: the light thrown back
 * at each cell, with 1 for indoors and 0 for out as its fourth, and the light of the lamps.
 */
export interface LightCells {
  w: number;
  h: number;
  bounce: Float32Array;
  lamps: Float32Array;
}

/** Work out the light inside a center as it stands. */
export function lightCells(sim: Sim): LightCells {
  const { world, s } = sim;
  const w = world.w * CELLS;
  const h = world.h * CELLS;
  const zones = new Int32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) zones[y * w + x] = world.zoneAt(Math.floor(x / CELLS), Math.floor(y / CELLS));

  const rooms = new Map(s.rooms.map((r) => [r.id, bounceOf(ROOMS[r.type].floor[0])]));
  const hall = paler(HALL_BOUNCE, BOUNCE_COLOR, BOUNCE_LIGHT);
  const bounce = new Float32Array(w * h * 4);
  zones.forEach((zone, i) => {
    if (zone >= 0) bounce.set([...(rooms.get(zone) ?? hall), 1], i * 4);
  });

  const lamps = new Float32Array(w * h * 4);
  for (const it of s.items) {
    const lit = LIT[it.type];
    if (!lit) continue;
    const [color, power, reach] = lit;
    const light = paler(asLight(color), LAMP_COLOR, LAMP_LIGHT * power);
    const [x, y] = itemCenter(it);
    pool(lamps, zones, w, h, x * CELLS, y * CELLS, reach, light);
  }
  return { w, h, bounce, lamps };
}

/** Lay one lamp's light over the cells it reaches, falling off with distance and held in by its own room's walls. */
function pool(
  out: Float32Array,
  zones: Int32Array,
  w: number,
  h: number,
  cx: number,
  cy: number,
  reach: number,
  light: RGB,
) {
  const home = zones[Math.floor(cy) * w + Math.floor(cx)];
  const r = reach * CELLS;
  for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(h, cy + r); y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(w, cx + r); x++) {
      const i = y * w + x;
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / CELLS;
      if (zones[i] !== home || d >= reach) continue;
      const edge = 1 - (d / reach) ** 2;
      const k = (edge * edge) / (1.1 + d * d * 0.45);
      light.forEach((v, c) => (out[i * 4 + c] = (out[i * 4 + c] ?? 0) + v * k));
    }
}

/** What three.js takes for a grid of light probes: this flag, a texture, and three vectors it hands the shaders with it. */
class LightField extends THREE.Object3D {
  readonly isLightProbeGrid = true;
  readonly texture: THREE.Data3DTexture;
  /** `min`: how bright the lamps and the light thrown back are. `max`: the lot's size in tiles, and the sun indoors. */
  readonly boundingBox = new THREE.Box3();
  /** The sky's light indoors, and two numbers unused. */
  readonly resolution = new THREE.Vector3();
  private data: Uint16Array;

  constructor(private sim: Sim) {
    super();
    const { w, h } = sim.world;
    this.data = new Uint16Array(w * h * CELLS * CELLS * 2 * 4);
    this.texture = new THREE.Data3DTexture(this.data, w * CELLS, h * CELLS, 2);
    this.texture.format = THREE.RGBAFormat;
    this.texture.type = THREE.HalfFloatType;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.boundingBox.max.set(w, h, 1);
  }

  /** Work the light out again for the center as it stands. */
  build() {
    const { bounce, lamps } = lightCells(this.sim);
    const { data } = this;
    bounce.forEach((v, i) => (data[i] = THREE.DataUtils.toHalfFloat(v)));
    lamps.forEach((v, i) => (data[bounce.length + i] = THREE.DataUtils.toHalfFloat(v)));
    this.texture.needsUpdate = true;
  }

  /** Set the light for the moment, dimmed in a storm and gone in a power cut. */
  tune({ level, gray, out }: Pick<Lights, 'level' | 'gray' | 'out'>) {
    const on = 1 - out;
    /** What is left indoors of a kind of daylight: this share of it, or all of it once the building's own light is out. */
    const inside = (share: number) => 1 - (1 - share) * on;
    this.boundingBox.min.set(on * (1 + gray * STORM_LAMPS), on * level, 0);
    this.boundingBox.max.z = inside(SUN_INSIDE);
    this.resolution.x = inside(SKY_INSIDE);
  }
}

/** The light indoors, kept in step with the center: in the scene drawn Full, and out of it drawn Plain. */
export class IndoorLight {
  private field: LightField | null = null;
  /** Whether the light has to be worked out again before the next frame that is drawn. */
  private due = true;

  constructor(
    private scene: THREE.Scene,
    private sim: Sim,
  ) {
    this.restyle();
  }

  /** Put the light in the scene or take it out, for the Graphics setting now in use. */
  restyle() {
    // left out too if a newer three.js no longer has the code the patch looks for
    const on = fancy() && lightIndoors();
    if (on && !this.field) {
      this.field = new LightField(this.sim);
      this.scene.add(this.field);
    } else if (!on && this.field) {
      this.scene.remove(this.field);
      this.field.texture.dispose();
      this.field = null;
    }
    this.due = true;
  }

  /** The building, or what is in it, has changed. */
  changed() {
    this.due = true;
  }

  /** Bring the light up to the moment, for a frame about to be drawn. */
  ready(lights: Lights) {
    if (!this.field) return;
    if (this.due) this.field.build();
    this.due = false;
    this.field.tune(lights);
  }
}
