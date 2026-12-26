// Merging the parts of a model that never move, so it takes a few draw calls rather than one for every part.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { isOwned, owned } from '../disposal';
import { carried, surfaceOf } from './parts';

/** The merged shapes made for each kind of model, kept for good and shared by every copy, like those in parts.ts. */
const merged = new Map<string, (THREE.BufferGeometry | null)[]>();

/** Add every object named in a model's parts, wherever it is kept: these move, show or hide while the game runs. */
function named(value: unknown, out: Set<THREE.Object3D>) {
  if ((value as Partial<THREE.Object3D> | null)?.isObject3D) out.add(value as THREE.Object3D);
  else if (Array.isArray(value)) for (const v of value) named(v, out);
  else if (value && typeof value === 'object' && !(value instanceof THREE.Material))
    for (const v of Object.values(value)) named(v, out);
}

/** Is this a part that never moves, shows or hides, and draws the same merged as on its own? */
function still(o: THREE.Object3D, root: THREE.Object3D, moving: Set<THREE.Object3D>): o is THREE.Mesh {
  if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || o.children.length > 0) return false;
  const material = o.material as THREE.Material | THREE.Material[];
  // see-through parts are drawn back to front one by one, and a mirrored part has its faces turned inside out
  if (Array.isArray(material) || material.transparent || o.renderOrder !== 0) return false;
  if (o.matrixWorld.determinant() < 0) return false;
  for (let p: THREE.Object3D | null = o; p && p !== root; p = p.parent) if (!p.visible || moving.has(p)) return false;
  return true;
}

/**
 * What has to match for parts to be merged: their shadows, the kind of shape data they hold, and their material, but
 * for shared ones that differ only in color and roughness, whose parts go into one shape with those in it.
 */
function bucketKey(m: THREE.Mesh) {
  const attributes = Object.keys(m.geometry.attributes).sort().join();
  const material = m.material as THREE.Material;
  return `${surfaceOf(material) ?? material.uuid}|${m.castShadow}|${m.receiveShadow}|${attributes}`;
}

/** Are these parts of more than one material, so the shape they are merged into has to carry their colors? */
const mixed = (parts: THREE.Mesh[]) => parts.some((m) => m.material !== parts[0]?.material);

/** A part's shape as it stands in the model, listing its corners in order if it has no list, and colored if asked. */
function placed(m: THREE.Mesh, toRoot: THREE.Matrix4, colored: boolean) {
  const shape = m.geometry.clone().applyMatrix4(toRoot.clone().multiply(m.matrixWorld));
  const n = shape.getAttribute('position').count;
  if (!shape.index) shape.setIndex(Array.from({ length: n }, (_, i) => i));
  if (colored) {
    const { color, roughness } = m.material as THREE.MeshStandardMaterial;
    const colors = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) colors.set([color.r, color.g, color.b, roughness], i * 4);
    shape.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  }
  return shape;
}

/** How many vertices these parts have between them. */
const vertices = (parts: THREE.Mesh[]) => parts.reduce((n, m) => n + m.geometry.getAttribute('position').count, 0);

/**
 * Merge the parts of a model that never move into one mesh for each kind of surface, in place. Parts named in the model's
 * parts (see `ItemParts`), and anything inside them, are left as they are so they can still move.
 *
 * Given a kind, the merged shapes made for the first model of that kind are shared by every later one, so every model
 * of a kind must be built the same way. Without one, the merged shapes belong to this model alone (see `owned`), to be
 * freed with it, and the parts' own shapes it owned are freed now.
 */
export function mergeStill(root: THREE.Object3D, kind?: string) {
  root.updateMatrixWorld(true);
  const moving = new Set<THREE.Object3D>();
  named(root.userData, moving);
  const buckets = new Map<string, THREE.Mesh[]>();
  root.traverse((o) => {
    if (!still(o, root, moving)) return;
    const key = bucketKey(o);
    const bucket = buckets.get(key);
    if (bucket) bucket.push(o);
    else buckets.set(key, [o]);
  });
  // a part alone gains nothing from merging
  const groups = [...buckets.values()].filter((b) => b.length > 1);
  const toRoot = root.matrixWorld.clone().invert();
  let shapes = kind === undefined ? undefined : merged.get(kind);
  if (!shapes) {
    shapes = groups.map((b) => {
      // null if the shapes cannot be merged after all, whatever the types say
      const colored = mixed(b);
      const shape = mergeGeometries(
        b.map((m) => placed(m, toRoot, colored)),
        false,
      ) as THREE.BufferGeometry | null;
      return shape && kind === undefined ? owned(shape) : shape;
    });
    if (kind !== undefined) merged.set(kind, shapes);
  }
  // built differently from the first of its kind, so the shared shapes do not fit: leave its parts as they are
  if (
    shapes.length !== groups.length ||
    groups.some((b, i) => !!shapes[i] && shapes[i].getAttribute('position').count !== vertices(b))
  )
    return;
  groups.forEach((b, i) => {
    const shape = shapes[i];
    const first = b[0];
    if (!shape || !first) return;
    const kind = mixed(b) ? surfaceOf(first.material as THREE.Material) : undefined;
    const mesh = new THREE.Mesh(shape, kind ? carried(kind) : first.material);
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    root.add(mesh);
    for (const m of b) {
      m.removeFromParent();
      if (kind === undefined && isOwned(m.geometry)) m.geometry.dispose();
    }
  });
}
