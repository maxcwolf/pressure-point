// The Crystal Grid model.

import type * as THREE from 'three';

import { bevel, cyl, joined, mat, put, torus, WOOD } from '../parts';
import { BRASS, lathe } from './craft';
import { idle } from './idle';

/** Build the Crystal Grid model: a round pedestal table inlaid with a star, a cluster in the middle and points round it. */
export function buildCrystalGrid(g: THREE.Group) {
  const wood = mat(WOOD, 0.4);
  put(
    g,
    lathe('grid-pedestal', [
      [0, 0],
      [0.24, 0],
      [0.25, 0.025],
      [0.12, 0.07],
      [0.06, 0.16],
      [0.085, 0.27],
      [0.055, 0.38],
      [0.12, 0.47],
      [0.2, 0.5],
      [0, 0.5],
    ]),
    wood,
  );
  put(g, cyl(0.39, 0.37, 0.045, 40), wood, 0, 0.522, 0);
  put(g, torus(0.375, 0.014), mat(BRASS, 0.28), 0, 0.545, 0).rotation.x = Math.PI / 2;
  put(g, cyl(0.345, 0.345, 0.008, 40), mat(0x33284a, 0.35), 0, 0.548, 0);
  for (let i = 0; i < 6; i++)
    put(g, bevel(0.6, 0.006, 0.01, 0.002), mat(BRASS, 0.3), 0, 0.553, 0).rotation.y = (i / 6) * Math.PI;
  put(g, torus(0.22, 0.005), mat(BRASS, 0.3), 0, 0.553, 0).rotation.x = Math.PI / 2;
  const quartz = idle(mat(0xd9c8f5, 0.1, 0.35), { kind: 'glint', pace: 0.9 });
  const rose = idle(mat(0xf2b8d6, 0.1, 0.28), { kind: 'glint', pace: 0.9 });
  /** A six-sided crystal with a pointed end. */
  const point = (r: number, h: number) =>
    joined(`fine-crystal|${r}|${h}`, [
      [cyl(r, r * 0.86, h * 0.72, 6), 0, h * 0.36, 0],
      [cyl(0.001, r, h * 0.28, 6), 0, h * 0.86, 0],
    ]);
  put(g, point(0.062, 0.38), quartz, 0, 0.55, 0);
  for (const [a, h] of [
    [0.4, 0.22],
    [1.9, 0.17],
    [3.2, 0.24],
    [4.9, 0.18],
  ] as const) {
    const p = put(g, point(0.036, h), quartz, Math.cos(a) * 0.055, 0.55, Math.sin(a) * 0.055);
    p.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = i % 2 ? 0.3 : 0.22;
    const p = put(
      g,
      point(i % 2 ? 0.024 : 0.036, i % 2 ? 0.09 : 0.18),
      i % 2 ? rose : quartz,
      Math.cos(a) * r,
      0.55,
      Math.sin(a) * r,
    );
    p.rotation.y = a;
  }
}
