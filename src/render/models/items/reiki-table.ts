// The Reiki Table model.

import * as THREE from 'three';

import { at } from '../../../core/util';
import { linensMaterial } from '../linens';
import { bevel, capsule, CREAM, cyl, mat, partsOf, put, rbox, sph, torus, WOOD } from '../parts';
import { treatmentTable } from './craft';

/** Pale purple quartz, a little see-through. */
const QUARTZ = new THREE.MeshStandardMaterial({
  color: 0xd9c8f5,
  roughness: 0.15,
  transparent: true,
  opacity: 0.85,
  emissive: 0x9b7fd1,
  emissiveIntensity: 0.35,
});

/** The colors of the seven chakras, from the root up to the crown. */
const CHAKRAS = [0xe5484d, 0xf08a4b, 0xf2c14e, 0x3bb273, 0x4a9fe0, 0x5b5fc7, 0x9b6fd1];

/** Build the Reiki Table model. */
export function buildReikiTable(g: THREE.Group) {
  treatmentTable(g, 0xf6f1e6, WOOD);
  const linens = linensMaterial(0xd9b24a);
  put(g, rbox(0.8, 0.04, 0.52, 0.018), linens, 0, 0.66, 0.58);
  for (const s of [-1, 1]) put(g, bevel(0.018, 0.17, 0.5, 0.008), linens, s * 0.4, 0.575, 0.58);
  for (const [z, c] of [
    [0.38, 0xf5e6bd],
    [0.44, 0xb98a2e],
  ] as const)
    put(g, bevel(0.806, 0.012, 0.03, 0.005), mat(c, 0.9), 0, 0.68, z);
  for (let i = 0; i < 15; i++) put(g, capsule(0.009, 0.045), mat(0xf5e6bd, 0.9), -0.37 + i * 0.053, 0.62, 0.86);
  put(g, rbox(0.52, 0.14, 0.27, 0.065), mat(CREAM, 0.92), 0, 0.71, -0.7);
  put(g, bevel(0.03, 0.12, 0.25, 0.012), mat(0xd9b24a, 0.8), 0.2, 0.713, -0.7);
  // what goes on or over the guest, one set per technique
  const usui = new THREE.Group();
  const glow = put(usui, torus(0.2, 0.025), mat(0xf7e7a8, 0.3, 1.4), 0, 1.15, 0);
  glow.rotation.x = Math.PI / 2;
  glow.castShadow = false;
  const crystal = new THREE.Group();
  for (const [x, z] of [
    [0, -0.25],
    [-0.09, -0.08],
    [0.09, -0.08],
    [0, 0.08],
    [0, 0.25],
  ]) {
    const point = put(crystal, cyl(0.002, 0.032, 0.11, 6), QUARTZ, x, 0.99, z);
    point.castShadow = false;
  }
  const sound = new THREE.Group();
  const bowl = put(sound, sph(0.08, 14), mat(0xc9963f, 0.3), 0, 0.97, 0);
  bowl.scale.y = 0.55;
  bowl.castShadow = false;
  put(sound, torus(0.08, 0.008), mat(0x8a6420, 0.3), 0, 1.0, 0).rotation.x = Math.PI / 2;
  const chakra = new THREE.Group();
  CHAKRAS.forEach((_, i) => {
    put(chakra, sph(0.026, 8), mat(at(CHAKRAS, i), 0.3, 0.9), 0, 0.97, 0.3 - i * 0.09).castShadow = false;
  });
  const session = { usui, crystal, sound, chakra };
  for (const group of Object.values(session)) {
    group.visible = false;
    g.add(group);
  }
  partsOf(g).session = session;
  partsOf(g).linens = linens;
}
