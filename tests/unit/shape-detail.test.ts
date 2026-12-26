// The shared shapes the items are made of take only the triangles their size shows: a drawer's handle a tenth of a
// globe's. Drawn without a graphics card, a frame's cost goes by its triangles, and the items are most of them.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { lathe } from '../../src/render/models/items/craft';
import { capsule, cyl, rbox, sph } from '../../src/render/models/parts';

/** How many triangles a shape has. */
const triangles = (g: THREE.BufferGeometry) => (g.index ?? g.getAttribute('position')).count / 3;

describe("a shared shape's detail", () => {
  it('goes by its size', () => {
    expect(triangles(sph(0.02))).toBeLessThan(triangles(sph(0.4)) / 3);
    expect(triangles(cyl(0.01, 0.01, 0.3))).toBeLessThan(triangles(cyl(0.3, 0.3, 0.3)));
    expect(triangles(capsule(0.009, 0.05))).toBeLessThan(triangles(capsule(0.12, 0.3)) / 3);
    expect(triangles(rbox(0.3, 0.2, 0.02, 0.01))).toBeLessThan(triangles(rbox(1, 1, 1, 0.12)) / 4);
  });

  it('is never more than was asked for, so a shape meant to have six sides has six', () => {
    expect(cyl(0.4, 0.4, 1, 6).parameters.radialSegments).toBe(6);
  });
});

describe('a shape turned on a lathe', () => {
  const leg = [
    [0.02, 0],
    [0.035, 0.05],
    [0.02, 0.1],
    [0.03, 0.45],
    [0.04, 0.5],
  ] as const;

  it('spends its rings where the outline bends, and stays as wide and tall as drawn', () => {
    const shape = lathe('test leg', leg, 14);
    // five rings for every point given, before those that show nothing are left out
    expect(triangles(shape)).toBeLessThan(leg.length * 5 * 14 * 2 * 0.75);
    shape.computeBoundingBox();
    const size = shape.boundingBox!.getSize(new THREE.Vector3());
    expect(size.y).toBeCloseTo(0.5, 5);
    expect(size.z).toBeGreaterThan(2 * (0.04 - 0.0025));
  });

  it('is shaded facing outward', () => {
    const shape = lathe('test leg', leg, 14);
    const [at, to] = [shape.getAttribute('position'), shape.getAttribute('normal')];
    for (let i = 0; i < at.count; i++) expect(at.getX(i) * to.getX(i) + at.getZ(i) * to.getZ(i)).toBeGreaterThan(0);
  });
});
