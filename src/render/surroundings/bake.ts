// Putting the surroundings together to be drawn in a few goes. A village is a couple of thousand small parts in forty
// colors, and a draw for each color of each cottage came to a thousand draws a frame; so every part that stays put is
// laid into one shape with its color in its corners, and so is each thing that moves, in the place it moves about.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { must } from '../../core/util';
import { mergeStill } from '../models/merge';
import { castsShadow } from '../models/parts';

/** Mark a part that moves on its own within something that moves: a car's wheels, a sheep's head. */
export function joint<O extends THREE.Object3D>(o: O): O {
  o.userData.joint = true;
  return o;
}

/** Whether something moves, so what is in it is baked in a shape of its own. */
const movesAlone = (o: THREE.Object3D) => !!o.userData.tick || !!o.userData.joint;

/** How rough the paints everything is baked in are: each part takes the nearest to its own. */
const ROUGH = [0.3, 0.5, 0.7, 0.92] as const;
const PAINTS = ROUGH.map(
  (roughness) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness, vertexColors: true }),
);

/** Which paint is nearest a roughness. */
const paintFor = (roughness: number) =>
  ROUGH.reduce((best, r, i) => (Math.abs(r - roughness) < Math.abs((ROUGH[best] ?? 0) - roughness) ? i : best), 0);

const size = new THREE.Vector3();

/** How big a thing that moves must be, in meters, to be baked in more than one paint: a car, a wheel or a duck is not. */
const MANY_PAINTS = 1.6;

/** Parts to be baked into one shape: the paint they take, whether they cast a shadow, and their shapes in place. */
interface Bucket {
  paint: number;
  shadow: boolean;
  parts: THREE.Mesh[];
  shapes: THREE.BufferGeometry[];
}

/** Whether a part is one plain color, so its color can go into its corners. */
function plain(o: THREE.Object3D): o is THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> {
  if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || movesAlone(o) || o.children.length)
    return false;
  const m = o.material as THREE.Material;
  return (
    m instanceof THREE.MeshStandardMaterial &&
    !m.transparent &&
    !m.map &&
    !m.vertexColors &&
    m.emissive.getHex() === 0 &&
    m.side === THREE.FrontSide &&
    !Object.hasOwn(m, 'onBeforeCompile') &&
    o.matrixWorld.determinant() > 0
  );
}

/** A part's shape where it stands in what it is baked into, every corner in its color. */
function laid(part: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>, into: THREE.Matrix4) {
  const from = part.geometry;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', from.getAttribute('position').clone());
  g.setAttribute('normal', from.getAttribute('normal').clone());
  const n = from.getAttribute('position').count;
  const { r, g: green, b } = part.material.color;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) colors.set([r, green, b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setIndex(from.index ? Array.from(from.index.array) : Array.from({ length: n }, (_, i) => i));
  return g.applyMatrix4(into.clone().multiply(part.matrixWorld));
}

/**
 * Bake everything under a root that keeps still into a few shapes, in place, and each thing in it that moves into
 * shapes of its own (see `moves` and `joint`). What gives light keeps its own material, and is given a halo only where
 * the scene asks for one: lamps on a pier do, a car's lights by day do not.
 */
export function bake<O extends THREE.Object3D>(root: O, halos = false): O {
  root.updateMatrixWorld(true);
  const anchors: THREE.Object3D[] = [root];
  root.traverse((o) => {
    if (o !== root && movesAlone(o) && !(o instanceof THREE.Mesh)) anchors.push(o);
  });
  for (const anchor of anchors) {
    const buckets = new Map<string, Bucket>();
    const into = anchor.matrixWorld.clone().invert();
    /** Gather the parts that stay put in this anchor. */
    const gather = (o: THREE.Object3D) => {
      if (plain(o)) {
        const shape = laid(o, into);
        shape.computeBoundingBox();
        const shadow = o.castShadow && castsShadow(must(shape.boundingBox, 'its box').getSize(size));
        const paint = paintFor(o.material.roughness);
        const key = `${paint}|${shadow}`;
        const bucket = buckets.get(key) ?? { paint, shadow, parts: [], shapes: [] };
        buckets.set(key, bucket);
        bucket.parts.push(o);
        bucket.shapes.push(shape);
      } else for (const c of o.children) if (!movesAlone(c)) gather(c);
    };
    gather(anchor);
    if (anchor !== root) onePaint(buckets);
    for (const { paint, shadow, parts, shapes } of buckets.values()) {
      const mesh = new THREE.Mesh(must(mergeGeometries(shapes), 'the surroundings baked'), PAINTS[paint]);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      for (const p of parts) p.removeFromParent();
      anchor.add(mesh);
    }
  }
  // what is left is what gives light, a material each, and what is copied for many
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    /** The surroundings are not there to be clicked: a click goes through to what is behind them. */
    o.raycast = () => undefined;
  });
  lights(root, halos);
  return root;
}

/** Lay all of something small that moves into the paint of its biggest part, so it is drawn in one go. */
function onePaint(buckets: Map<string, Bucket>) {
  const all = [...buckets.values()];
  const whole = new THREE.Box3();
  let [most, paint] = [0, 0];
  for (const b of all)
    for (const shape of b.shapes) {
      const box = must(shape.boundingBox, 'its box');
      whole.union(box);
      const { x, y, z } = box.getSize(size);
      if (x * y * z > most) [most, paint] = [x * y * z, b.paint];
    }
  if (all.length < 2 || Math.max(...whole.getSize(size).toArray()) > MANY_PAINTS) return;
  buckets.clear();
  buckets.set('one', {
    paint,
    shadow: all.some((b) => b.shadow),
    parts: all.flatMap((b) => b.parts),
    shapes: all.flatMap((b) => b.shapes),
  });
}

/** Merge what gives light in each thing that moves, and in what keeps still, and say whether it is to have a halo. */
function lights(root: THREE.Object3D, halos: boolean) {
  const moving: THREE.Object3D[] = [];
  root.traverse((o) => {
    if (o !== root && movesAlone(o)) moving.push(o);
  });
  root.userData.moving = moving;
  mergeStill(root);
  delete root.userData.moving;
  for (const o of moving) {
    const inner = moving.filter((m) => m !== o);
    o.userData.moving = inner;
    if (!(o instanceof THREE.Mesh)) mergeStill(o);
    delete o.userData.moving;
  }
  if (!halos) root.userData.noHalos = true;
}
