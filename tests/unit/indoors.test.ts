// What drawing the scene Full does indoors: the light thrown back in the rooms and the pools round what gives light, the
// floors made of boards, carpet and tiles, and the patches to three.js's shaders that draw both.

import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';

import type { Sim } from '../../src/core/sim/sim';
import { FloorSurface, surfaceOfRoom, surfaceShader } from '../../src/render/floor-surface';
import { setGraphics } from '../../src/render/fx';
import { CELLS, IndoorLight, lightCells } from '../../src/render/indoor-light';
import { indoorChunk, lightIndoors } from '../../src/render/indoor-shaders';
import { warm } from '../../src/render/warm';
import { addMassage, freshSim } from './helpers';

/** Three.js's own code, before anything patches it. */
const STOCK = THREE.ShaderChunk.lights_fragment_begin;

afterEach(() => {
  setGraphics('full');
});

/** The light at the middle of a tile: what is thrown back there, whether it is indoors, and the lamps' light. */
function lightAt(sim: Sim, x: number, y: number) {
  const { w, bounce, lamps } = lightCells(sim);
  const i = ((y * CELLS + 2) * w + x * CELLS + 2) * 4;
  return { bounce: [...bounce.slice(i, i + 3)], indoors: bounce[i + 3], lamps: [...lamps.slice(i, i + 3)] };
}

/** The most any lamp gives any one spot, in any channel. */
const brightest = (sim: Sim) => lightCells(sim).lamps.reduce((a, b) => Math.max(a, b), 0);

describe('the light indoors', () => {
  it('is thrown back in the hall and the rooms, and not out of doors', () => {
    const sim = freshSim();
    const room = addMassage(sim);
    const { door, front } = sim.world.building;
    expect(lightAt(sim, room.x, room.y).indoors).toBe(1);
    expect(lightAt(sim, room.x, room.y).bounce.every((v) => v > 0.4)).toBe(true);
    expect(lightAt(sim, door[0], front - 1).indoors).toBe(1);
    expect(lightAt(sim, door[0], front + 2)).toMatchObject({ indoors: 0, bounce: [0, 0, 0], lamps: [0, 0, 0] });
  });

  it('comes from no lamp the player has not put there', () => {
    const sim = freshSim();
    sim.s.items.length = 0;
    expect(brightest(sim)).toBe(0);
  });

  it('pools round a salt lamp, falls off with distance and stops at its room’s walls', () => {
    const sim = freshSim();
    const room = addMassage(sim);
    sim.s.items.length = 0;
    const x = room.x + room.w - 1;
    const y = room.y + 1;
    expect(sim.placeItem('salt_lamp', x, y, 0, { free: true, roomId: room.id })).toBeTruthy();
    const [here = 0] = lightAt(sim, x, y).lamps;
    const [near = 0] = lightAt(sim, x - 1, y).lamps;
    const [far = 0] = lightAt(sim, x - 2, y).lamps;
    expect(here).toBeGreaterThan(near);
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
    // as near as the tile beside it in the room, but through the wall
    expect(lightAt(sim, x + 1, y).lamps).toEqual([0, 0, 0]);
  });

  it('is nearly white even from the most orange lamp, so no room turns orange', () => {
    const sim = freshSim();
    const room = addMassage(sim);
    sim.s.items.length = 0;
    sim.placeItem('salt_lamp', room.x, room.y, 0, { free: true, roomId: room.id });
    const [r = 0, , b = 0] = lightAt(sim, room.x, room.y).lamps;
    expect(b / r).toBeGreaterThan(0.4);
  });

  it('is in the scene drawn Full and out of it drawn Plain', () => {
    const scene = new THREE.Scene();
    const light = new IndoorLight(scene, freshSim());
    expect(scene.children).toHaveLength(1);
    setGraphics('plain');
    light.restyle();
    expect(scene.children).toHaveLength(0);
    setGraphics('full');
    light.restyle();
    expect(scene.children).toHaveLength(1);
  });

  it('goes out in a power cut, leaving the sun and the sky as they were', () => {
    const scene = new THREE.Scene();
    const light = new IndoorLight(scene, freshSim());
    const lights = { level: 1, gray: 0, out: 0 } as Parameters<IndoorLight['ready']>[0];
    const field = scene.children[0] as unknown as { boundingBox: THREE.Box3; resolution: THREE.Vector3 };
    light.ready(lights);
    expect(field.boundingBox.min.x).toBe(1);
    expect(field.boundingBox.max.z).toBeLessThan(1);
    light.ready({ ...lights, out: 1 });
    expect(field.boundingBox.min.toArray()).toEqual([0, 0, 0]);
    expect(field.boundingBox.max.z).toBe(1);
    expect(field.resolution.x).toBe(1);
  });

  it('finds the code it patches in the three.js installed, leaves other code alone, and patches it once', () => {
    const patched = indoorChunk(STOCK);
    expect(
      patched,
      "three.js's code for lights has changed: indoor-shaders.ts no longer finds its place",
    ).not.toBeNull();
    expect(patched).toContain('indoorBounce');
    expect(patched).not.toContain('getLightProbeGridIrradiance');
    expect(indoorChunk('void main() {}')).toBeNull();
    expect(lightIndoors()).toBe(true);
    const once = THREE.ShaderChunk.lights_fragment_begin;
    expect(lightIndoors()).toBe(true);
    expect(THREE.ShaderChunk.lights_fragment_begin).toBe(once);
  });
});

describe('the floors', () => {
  it('are made of what suits the room, softly, with the Recovery Lounge’s carpet at full strength', () => {
    expect(surfaceOfRoom({ type: 'massage' })).toEqual(['boards', 0.5]);
    expect(surfaceOfRoom({ type: 'acupuncture' })).toEqual(['herringbone', 0.5]);
    expect(surfaceOfRoom({ type: 'recovery' })).toEqual(['carpet', 1]);
  });

  it('stay painted in the rooms left as they were, where the player has chosen one, and drawn Plain', () => {
    for (const type of ['reiki', 'assess', 'restroom', 'training', 'pinpress', 'rebirth'] as const)
      expect(surfaceOfRoom({ type }), type).toBeUndefined();
    expect(surfaceOfRoom({ type: 'massage', floor: 'oak' })).toBeUndefined();
    expect(surfaceOfRoom({ type: 'massage', floor: 'standard' })).toBeDefined();
    setGraphics('plain');
    expect(surfaceOfRoom({ type: 'massage' })).toBeUndefined();
  });

  it('are noted for the shader under their own room and nowhere else', () => {
    const sim = freshSim();
    const room = addMassage(sim);
    const surface = new FloorSurface(sim);
    surface.note();
    const { w, h } = sim.world;
    /** What the shader is told a tile is made of. */
    const made = (x: number, y: number) => surface.data[((h - 1 - y) * w + x) * 4];
    expect(made(room.x, room.y)).toBeGreaterThan(0);
    expect(made(room.x + room.w - 1, room.y + room.h - 1)).toBeGreaterThan(0);
    expect(made(room.x - 1, room.y)).toBe(0);
    expect(made(room.x, room.y + room.h)).toBe(0);
    sim.decorateRoom(room.id, { floor: 'oak', wall: 'standard' });
    surface.note();
    expect(made(room.x, room.y)).toBe(0);
  });

  it('find the places they go in the three.js installed, and leave other code alone', () => {
    const { fragmentShader } = THREE.ShaderLib.standard;
    expect(
      surfaceShader(fragmentShader),
      "three.js's shader has changed: see PATCHES in floor-surface.ts",
    ).not.toBeNull();
    expect(surfaceShader('void main() {}')).toBeNull();
  });
});

describe('building programs ahead of time', () => {
  it('draws everything once, hidden or not, and leaves it as it was', () => {
    const scene = new THREE.Scene();
    const bare = new THREE.MeshBasicMaterial({ visible: false });
    const leaves = new THREE.Mesh(new THREE.BoxGeometry(), bare);
    const dust = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    dust.visible = false;
    dust.frustumCulled = false;
    scene.add(leaves, dust);
    const seen: boolean[] = [];
    const renderer = {
      /** Note what would be drawn. */
      render: () => seen.push(bare.visible, dust.visible, !leaves.frustumCulled),
    } as unknown as THREE.WebGLRenderer;
    warm(renderer, scene, new THREE.PerspectiveCamera(), [leaves, dust]);
    expect(seen).toEqual([true, true, true]);
    expect([bare.visible, leaves.visible, dust.visible]).toEqual([false, true, false]);
    expect([leaves.frustumCulled, dust.frustumCulled]).toEqual([true, false]);
  });
});
