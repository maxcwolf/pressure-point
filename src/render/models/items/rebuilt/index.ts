// The rebuilt item models, tried out against the ones in the game: which items have one, the building of them, and which
// are switched on. None is, unless a dev build's address asks for them: `?items=all`, or a list, `?items=sofa,plant`.

import type * as THREE from 'three';

import type { ItemType } from '../../../../core/data';
import { EQUIPMENT, OVER_PLAIN } from './equipment';
import { FURNITURE } from './furniture';

type Build = (g: THREE.Group) => void;

const EQUIPPED: Partial<Record<ItemType, Build>> = EQUIPMENT;
const OVER: Partial<Record<ItemType, (g: THREE.Group, plain: Build) => void>> = OVER_PLAIN;

/**
 * Build an item a showcase's own way into a group, if it has one, given how the game builds it otherwise. Returns which
 * look it got, for the merged shapes of every item of that look to be shared, or null to build it as the game always
 * does.
 */
export function furnish(g: THREE.Group, type: ItemType, id: number, plain: Build): number | null {
  const own = FURNITURE[type];
  if (own) {
    const look = id % own.looks;
    own.build(g, look);
    return look;
  }
  const build = EQUIPPED[type];
  const over = OVER[type];
  if (build) build(g);
  else if (over) over(g, plain);
  else return null;
  return 0;
}

/** The items drawn as their rebuilt models. */
let on: ReadonlySet<string> = new Set();

/** Every item with a rebuilt model. */
export const REBUILT = [...Object.keys(FURNITURE), ...Object.keys(EQUIPMENT), ...Object.keys(OVER_PLAIN)] as ItemType[];

/** Draw these items as their rebuilt models from now on, and any other as it is in the game. */
export function useRebuilt(items: readonly string[]) {
  on = new Set(items.includes('all') ? REBUILT : items);
}

/** Whether an item is drawn as its rebuilt model. */
export const rebuilt = (type: ItemType) => on.has(type);
