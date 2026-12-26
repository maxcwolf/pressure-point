// The Acupuncture Table model.

import * as THREE from 'three';

import { at } from '../../../core/util';
import { linensMaterial } from '../linens';
import { bevel, CHROME, CREAM, cyl, GLASS, LACQUER, mat, partsOf, put, sph, torus } from '../parts';
import { BRASS, treatmentTable } from './craft';

/** Build the Acupuncture Table model. */
export function buildAcuTable(g: THREE.Group) {
  treatmentTable(g, 0x8fcbb2, LACQUER);
  const linens = linensMaterial(CREAM);
  put(g, bevel(0.76, 0.028, 1.12, 0.013), linens, 0, 0.652, 0.22);
  for (const s of [-1, 1]) put(g, bevel(0.016, 0.15, 1.1, 0.007), linens, s * 0.385, 0.58, 0.22);
  put(g, bevel(0.765, 0.012, 0.05, 0.005), mat(0xb5523e, 0.8), 0, 0.667, -0.28);
  put(g, cyl(0.09, 0.09, 0.52, 22), mat(0xb5523e, 0.9), 0, 0.69, -0.72).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) put(g, torus(0.078, 0.014), mat(BRASS, 0.5), s * 0.26, 0.69, -0.72).rotation.y = Math.PI / 2;
  // what gets put on the guest's back, one set per technique
  /** Stand one needle with a colored tip at a spot. */
  const needle = (parent: THREE.Object3D, x: number, z: number, color: number) => {
    put(parent, cyl(0.01, 0.01, 0.16, 6), mat(CHROME, 0.3), x, 1.0, z).castShadow = false;
    put(parent, sph(0.024, 8), mat(color, 0.4), x, 1.08, z).castShadow = false;
  };
  const spots: [number, number][] = [
    [-0.07, -0.2],
    [0.07, -0.2],
    [-0.08, -0.05],
    [0.08, -0.05],
    [-0.07, 0.1],
    [0.07, 0.1],
    [-0.05, 0.25],
    [0.05, 0.25],
  ];
  const needles = new THREE.Group();
  spots.forEach(([x, z], i) => needle(needles, x, z, at([0xe5484d, 0xf2c14e, 0x4a9fe0], i % 3)));
  const cups = new THREE.Group();
  for (const [x, z] of spots.slice(0, 6)) {
    const cup = put(cups, sph(0.062, 12), GLASS, x, 0.95, z);
    cup.scale.y = 0.8;
    cup.castShadow = false;
  }
  const moxa = new THREE.Group();
  for (const [x, z] of [
    [0, -0.18],
    [0, 0.02],
    [0, 0.22],
  ]) {
    put(moxa, cyl(0.018, 0.03, 0.09, 8), mat(0x6b5a3a, 0.9), x, 0.97, z).castShadow = false;
    put(moxa, sph(0.022, 8), mat(0xff7a2f, 0.4, 1.2), x, 1.02, z).castShadow = false;
  }
  const electro = new THREE.Group();
  spots.slice(0, 4).forEach(([x, z], i) => {
    needle(electro, x, z, i % 2 ? 0x2a2a2e : 0xe5484d);
    const wire = put(electro, cyl(0.01, 0.01, 0.5, 6), mat(i % 2 ? 0x2a2a2e : 0xe5484d), x - 0.25, 1.1, z);
    wire.rotation.z = Math.PI / 2 - 0.12;
    wire.castShadow = false;
  });
  const session = { needling: needles, cupping: cups, moxa, electro };
  for (const group of Object.values(session)) {
    group.visible = false;
    g.add(group);
  }
  partsOf(g).session = session;
  partsOf(g).linens = linens;
}
