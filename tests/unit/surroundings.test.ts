// What lies round the lot drawn Full: the beach, the village, the farm and the streets. It is built from thousands of
// parts, so what it costs to draw is held to a budget here, and it must keep off the lot, out of the way of clicks,
// and out of a scene drawn Plain.

import * as THREE from 'three';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { CENTERS, H } from '../../src/core/data';
import { footprintOf } from '../../src/core/footprint';
import { lotWidth } from '../../src/core/land';
import { setGraphics } from '../../src/render/fx';
import { leavesFor } from '../../src/render/models/tree';
import { buildScenery } from '../../src/render/scenery';
import { SETTINGS } from '../../src/render/setting';
import { bake, joint } from '../../src/render/surroundings/bake';
import { inFarm, inVillage } from '../../src/render/surroundings/country';
import { moversOf, moves, run } from '../../src/render/surroundings/instances';
import { BLOSSOM, GREENS, PUMPKIN, WEEPING_SHADE } from '../../src/render/surroundings/seasons';

/** A gradient that takes no colors. */
const GRADIENT = {
  /** Take no notice of a color. */
  addColorStop: () => undefined,
};
/** A 2D context that accepts every call and draws nothing. */
const context = new Proxy(
  {},
  {
    /** Whatever is asked for is a method that does nothing, but making image data or a gradient. */
    get: (_, p) =>
      p === 'createImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => GRADIENT,
  },
);

beforeAll(() => {
  Object.assign(globalThis, {
    document: {
      /** A canvas that draws nothing. */
      createElement: () => ({
        width: 0,
        height: 0,
        style: {},
        /** The one context it has. */ getContext: () => context,
      }),
    },
  });
});
afterEach(() => {
  setGraphics('full');
  leavesFor('summer');
});

const centers = Object.values(CENTERS);

/** The scenery round a center as its game begins. */
function sceneryOf(center: (typeof centers)[number]) {
  const plots = center.plots.flatMap((p) => [...p.rects, ...(p.path ?? [])]);
  const look = center.scenery ?? 'park';
  return buildScenery(footprintOf(center.plot), look, SETTINGS[look], lotWidth(center), plots, !!center.highStreet);
}

/** What a scenery costs to draw a frame, every part in view: its draws and triangles, a shadow counted again. */
function cost(root: THREE.Object3D) {
  let [draws, triangles] = [0, 0];
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !(o.material as THREE.Material).visible) return;
    const geo = o.geometry as THREE.BufferGeometry;
    const times = (o.castShadow ? 2 : 1) * (o instanceof THREE.InstancedMesh ? o.count : 1);
    draws += o.castShadow ? 2 : 1;
    triangles += ((geo.index ?? geo.getAttribute('position')).count / 3) * times;
  });
  return { draws, triangles };
}

describe('the surroundings', () => {
  for (const center of centers) {
    it(`of ${center.name} keep to what a modest graphics card can draw`, () => {
      const { draws, triangles } = cost(sceneryOf(center));
      expect(draws).toBeLessThan(230);
      expect(triangles).toBeLessThan(1_300_000);
    });

    it(`of ${center.name} are not built drawn Plain`, () => {
      setGraphics('plain');
      const plain = sceneryOf(center);
      expect(moversOf(plain)).toEqual([]);
      expect(plain.getObjectByName('village') ?? plain.getObjectByName('farm')).toBeUndefined();
    });

    it(`of ${center.name} let every click through`, () => {
      const scenery = sceneryOf(center);
      scenery.updateMatrixWorld(true);
      for (const name of ['village', 'farm', 'street', 'beds', 'seafront']) {
        const part = scenery.getObjectByName(name);
        if (!part) continue;
        const down = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
        for (let x = -10; x < 50; x += 0.9)
          for (let z = -16; z < H; z += 1.3) {
            down.ray.origin.set(x, 20, z);
            expect(down.intersectObject(part, true)).toEqual([]);
          }
      }
    });
  }

  it('grow nothing in the creek or the farmyard', () => {
    for (const [center, taken] of [
      [CENTERS.willow, inVillage(lotWidth(CENTERS.willow))],
      [CENTERS.orchard, inFarm(lotWidth(CENTERS.orchard))],
    ] as const) {
      let copies = 0;
      sceneryOf(center)
        .getObjectByName('ground-cover')
        ?.traverse((o) => {
          const places = o.userData.places as Float64Array | undefined;
          for (let i = 0; i < (places?.length ?? 0); i += 2) {
            copies++;
            // the tile it is on is judged by its middle
            const [x, z] = [Math.floor(places![i]!) + 0.5, Math.floor(places![i + 1]!) + 0.5];
            expect(taken(x, z), `${center.name} at ${x},${z}`).toBe(false);
          }
        });
      expect(copies).toBeGreaterThan(100);
    }
  });

  it('turn with the seasons', () => {
    leavesFor('spring');
    expect([BLOSSOM.visible, PUMPKIN.visible, GREENS.visible]).toEqual([true, false, true]);
    leavesFor('autumn');
    expect([BLOSSOM.visible, PUMPKIN.visible, GREENS.visible]).toEqual([false, true, true]);
    leavesFor('winter');
    expect([BLOSSOM.visible, PUMPKIN.visible, GREENS.visible, WEEPING_SHADE.visible]).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});

describe('baking', () => {
  /** A box of a color, standing at x. */
  const box = (color: number, x: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    m.position.x = x;
    m.castShadow = true;
    return m;
  };

  it('lays what keeps still into one shape, each part in its own color and place', () => {
    const g = new THREE.Group();
    g.add(box(0xff0000, 0), box(0x0000ff, 5));
    bake(g);
    expect(g.children).toHaveLength(1);
    const { geometry } = g.children[0] as THREE.Mesh;
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.max.x).toBeCloseTo(5.5);
    const color = geometry.getAttribute('color');
    expect([color.getX(0), color.getZ(0)]).toEqual([1, 0]);
    expect([color.getX(color.count - 1), color.getZ(color.count - 1)]).toEqual([0, 1]);
  });

  it('leaves what moves free to move, with its own parts baked in it', () => {
    const [g, car, wheel] = [new THREE.Group(), new THREE.Group(), joint(new THREE.Group())];
    wheel.add(box(0x111111, 0), box(0x222222, 1));
    car.add(box(0xff0000, 0), box(0x00ff00, 1), wheel);
    moves(car, (t) => (car.position.x = t));
    g.add(box(0xffffff, 0), car);
    bake(g);
    run(moversOf(g), 3);
    expect(car.position.x).toBe(3);
    expect(car.parent).toBe(g);
    expect(wheel.parent).toBe(car);
    expect(wheel.children).toHaveLength(1);
    expect(car.children).toHaveLength(2);
  });
});
