// What moves outdoors on its own, apart from the game, while the scene is drawn Full: the wind in the trees and the
// grass (`wind.ts`), the small life on the lot (`life.ts`), and round it the water, the cars, the wheel on the pier and
// the rest of what moves in the surroundings (`surroundings/`). Drawn Plain, the outdoors stands still and empty.

import type * as THREE from 'three';

import type { Sim } from '../core/sim/sim';
import { prefersReducedMotion } from './camera-math';
import { fancy } from './fx';
import { LifeLayer } from './life';
import { raining } from './rain';
import { moversOf, run, type Tick } from './surroundings/instances';
import { blow } from './wind';

export class OutdoorsLayer {
  /** The small life outdoors, made the first time the scene is drawn Full. */
  private life: LifeLayer | null = null;
  /** What moves in the scenery as it was last built. */
  private movers: Tick[] = [];

  constructor(
    private scene: THREE.Scene,
    private sim: Sim,
  ) {}

  /** Take up the scenery as it is built, and put whatever moves in it in its place. */
  follow(scenery: THREE.Object3D) {
    this.movers = moversOf(scenery);
    run(this.movers, 0);
  }

  /** Move the wind's clock on, and the life outdoors, to `t` seconds of real time, `dt` since the last frame. */
  update(t: number, dt: number) {
    const full = fancy();
    if (full) {
      blow(t, dt, raining(this.sim));
      this.life ??= new LifeLayer(this.scene, this.sim);
      // for a player who asks for less motion the surroundings stay as they were built
      if (!prefersReducedMotion()) run(this.movers, t);
    }
    this.life?.update(t, dt, full);
  }
}
