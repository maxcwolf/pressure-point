// How items look where a kind comes in several looks, and the turned shapes they are made of.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { buildItem, lookOf, LOOKS } from '../../src/render/models/items';
import { lathe } from '../../src/render/models/items/craft';

/** How many corners a model is drawn with, which tells one kind of plant from another. */
function corners(model: THREE.Object3D) {
  let n = 0;
  model.traverse(
    (o) => (n += o instanceof THREE.Mesh ? (o.geometry as THREE.BufferGeometry).attributes.position!.count : 0),
  );
  return n;
}

/** The space inside a closed shape, less than none if its faces look inward. */
function volume(shape: THREE.BufferGeometry) {
  const p = shape.getAttribute('position');
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let sum = 0;
  for (let i = 0; i < shape.index!.count; i += 3) {
    a.fromBufferAttribute(p, shape.index!.getX(i));
    b.fromBufferAttribute(p, shape.index!.getX(i + 1));
    c.fromBufferAttribute(p, shape.index!.getX(i + 2));
    sum += a.dot(b.cross(c)) / 6;
  }
  return sum;
}

describe('an item whose kind comes in several looks', () => {
  it('goes by its own number, so each keeps its look and neighbors differ', () => {
    expect([5, 6, 7, 8].map((id) => lookOf('plant', id))).toEqual([1, 2, 3, 0]);
    expect(lookOf('sofa', 7)).toBe(0);
  });

  it('comes in four kinds of plant, the same number always the same kind', () => {
    const kinds = Array.from({ length: LOOKS.plant! }, (_, id) => corners(buildItem('plant', { id })));
    expect(new Set(kinds).size).toBe(4);
    expect(corners(buildItem('plant', { id: 6 }))).toBe(kinds[2]);
  });
});

describe('a shape turned on a lathe', () => {
  it('faces outward whichever way along its outline is given', () => {
    const outline = [
      [0, 0],
      [0.3, 0],
      [0.3, 0.5],
      [0, 0.5],
    ] as const;
    expect(volume(lathe('test-up', outline))).toBeGreaterThan(0);
    expect(volume(lathe('test-down', [...outline].reverse()))).toBeGreaterThan(0);
  });
});
