// What grows in the surroundings, in materials of its own, so the light turns it with the season as it does the trees
// and the ground cover and nothing is built again: the shrubs and long grass fade in autumn and winter, the flowers are
// out in spring and summer only, the willows go gold and then to bare brown whips, and the farm's field is picked.

import * as THREE from 'three';

import type { Season } from '../../core/format';
import { sway } from '../wind';

const WHITE = 0xffffff;

/** Shrubs in beds and gardens, each copy in a green of its own. */
export const SHRUB = sway(new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.75 }), 0.02);
/** Long grass, in beds, on dunes and in meadows. */
export const LONG_GRASS = sway(new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.85 }), 0.35);
/** Dune grass, which is much the same all year. */
export const DUNE_GRASS = sway(new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.75 }), 0.35);
/** Flowers in beds and meadows. */
export const BLOSSOM = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.75 });
/** A weeping willow's hanging strands, which give in the wind more than any other tree's leaves. */
export const WEEPING = sway(
  new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.8, side: THREE.DoubleSide }),
  0.03,
);
/** The dome of shade behind a willow's strands, gone with the leaves in winter. */
export const WEEPING_SHADE = sway(new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.95 }), 0.03);
/** The farm's greens in the ground, and the pumpkins among them with their stalks. */
export const GREENS = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.75 });
export const PUMPKIN = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.5 });

/** What each season does to the greens above: what their own colors are multiplied by. */
const TINTS: Readonly<Record<Season, { shrub: number; grass: number; willow: number }>> = {
  spring: { shrub: 0xffffff, grass: 0xffffff, willow: 0xffffff },
  summer: { shrub: 0xf2f4e6, grass: 0xfff4d0, willow: 0xf0f2e0 },
  autumn: { shrub: 0xe6d2a4, grass: 0xffd98c, willow: 0xffd070 },
  winter: { shrub: 0xb9b8a8, grass: 0xe6d0b4, willow: 0xb58c70 },
};

/** Turn what grows in the surroundings to a season. */
export function surroundingsFor(season: Season) {
  const { shrub, grass, willow } = TINTS[season];
  SHRUB.color.setHex(shrub);
  LONG_GRASS.color.setHex(grass);
  WEEPING.color.setHex(willow);
  WEEPING_SHADE.color.setHex(willow);
  WEEPING_SHADE.visible = season !== 'winter';
  BLOSSOM.visible = season === 'spring' || season === 'summer';
  GREENS.visible = season !== 'winter';
  PUMPKIN.visible = season === 'summer' || season === 'autumn';
}
