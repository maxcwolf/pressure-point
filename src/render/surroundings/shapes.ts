// Rounded shapes for the surroundings, with far fewer triangles than the items' own (`models/parts.ts`): the items are
// looked at up close, and the surroundings are hundreds of planks, posts and stones seen from across the lot.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { cached } from '../models/parts';

/** A box with its edges rounded, in one step, or two where the rounding is broad enough to see. */
export const rbox = (w: number, h: number, d: number, r = 0.05) =>
  cached(`far-box|${w}|${h}|${d}|${r}`, () => {
    const round = Math.min(r, w / 2, h / 2, d / 2);
    return new RoundedBoxGeometry(w, h, d, round >= 0.08 ? 2 : 1, round);
  });

/** A plain box, for planks and cords laid by the hundred, whose edges are never seen. */
export const plank = (w: number, h: number, d: number) =>
  cached(`far-plank|${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));

/** A capsule. */
export const capsule = (r: number, len: number) =>
  cached(`far-capsule|${r}|${len}`, () => new THREE.CapsuleGeometry(r, len, r < 0.05 ? 2 : 3, r < 0.05 ? 7 : 10));
