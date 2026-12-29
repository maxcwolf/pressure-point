// The Gawp: how the guests look at a spectacle, whether a guest running round on a really bad trip, a fire or an
// accident on the floor. Heads snap round, nearest first, and follow it down the room; the front row hops back and
// anyone on a bench lifts their feet. Then everyone faces front again, rather too quickly. Each further look is
// smaller, and by the fourth, one of them checks the time. Staff never look: they have seen it before.
//
// Nothing here is saved or bears on the game: it is worked out afresh from where people are shown, on the game's clock.

/** Something worth a look, in tiles, in a zone of the map (a room, or the corridors). */
export interface Spectacle {
  /** The same from frame to frame, and different for each. */
  key: string;
  x: number;
  y: number;
  zone: number;
}

/** Someone who might look, where they are shown. */
export interface Onlooker {
  id: number;
  x: number;
  y: number;
  zone: number;
  /** Which way they face, in radians. */
  facing: number;
  /** Whether they stand or sit where they are, rather than walk by. */
  still: boolean;
}

/** How someone is looking, this moment. */
export interface Gawp {
  /** Which way it is from straight ahead, in radians, positive to their left. */
  yaw: number;
  /** How much they turn to it, from 0 to 1. */
  amount: number;
  /** How high into a hop back from it they are, from 0 to 1. */
  hop: number;
  /** Whether it is right by them, so they lift their feet out of its way if they are sitting. */
  close: boolean;
  /** How far into a look at their watch instead they are, from 0 to 1. */
  clock: number;
}

export const GAWP = {
  /** How near a spectacle is to be looked at, and how much further it goes before it is out of sight, in tiles. */
  reach: 5.5,
  slack: 0.7,
  /** How near it comes for the front row to hop back, in tiles. */
  close: 1.7,
  /** How much later each tile further off someone looks, in seconds. */
  ripple: 0.09,
  /** How long a look lasts, and how long they face front before the next, in seconds. */
  lasts: 3.5,
  rest: 2.5,
  /** How much they turn on each look in turn. After the last they do not look at all. */
  looks: [1, 0.75, 0.5, 0.25],
  /** How long a hop back lasts, in seconds, how many each spectacle is worth, and how long between them. */
  hopLasts: 0.4,
  hops: 2,
  hopEvery: 3,
} as const;

/** One person's looks at one spectacle so far. */
interface Looking {
  looks: number;
  from: number;
  until: number;
  hops: number;
  hopAt: number;
  /** Which side they last turned to it, kept as it passes behind them so the head does not whip round. */
  side: number;
}

/** What has been seen of one spectacle: each person's looks at it, and whoever has checked the time over it. */
interface Seen {
  by: Map<number, Looking>;
  clock?: number;
}

const NOBODY: ReadonlyMap<number, Gawp> = new Map();
const TURN = Math.PI * 2;
/** How far behind someone a spectacle is for them to go on looking over the same shoulder, in radians. */
const BEHIND = 2.4;

/** An angle toward a spectacle from straight ahead, over the shoulder they last looked over if it is behind them. */
function turnTo(p: Onlooker, at: Spectacle, l: Looking) {
  const a = Math.atan2(at.x - p.x, at.y - p.y) - p.facing;
  const yaw = a - TURN * Math.round(a / TURN);
  if (l.side && Math.abs(yaw) > BEHIND) return l.side * Math.abs(yaw);
  l.side = Math.sign(yaw);
  return yaw;
}

/** Keeps track of who has looked at what, from frame to frame. */
export class Gawkers {
  private seen = new Map<string, Seen>();

  /** Who is looking at something this moment, and how: nobody at all on nearly every frame. */
  update(t: number, spectacles: readonly Spectacle[], people: Iterable<Onlooker>): ReadonlyMap<number, Gawp> {
    if (!spectacles.length) {
      if (this.seen.size) this.seen.clear();
      return NOBODY;
    }
    for (const key of this.seen.keys()) if (!spectacles.some((x) => x.key === key)) this.seen.delete(key);
    const out = new Map<number, Gawp>();
    for (const p of people) {
      let at: Spectacle | undefined;
      let d: number = GAWP.reach + GAWP.slack;
      for (const x of spectacles) {
        const far = Math.hypot(x.x - p.x, x.y - p.y);
        if (x.zone === p.zone && far < d) [at, d] = [x, far];
      }
      const gawp = at ? this.look(t, p, at, d) : undefined;
      if (gawp) out.set(p.id, gawp);
      if (!at) this.lookAway(t, p.id);
    }
    return out;
  }

  /** Someone with nothing in sight faces front at once, however long they had left to look. */
  private lookAway(t: number, id: number) {
    for (const { by } of this.seen.values()) {
      const l = by.get(id);
      if (l && l.until > t) l.until = t;
    }
  }

  /** How someone looks at the nearest spectacle this moment, if they do. */
  private look(t: number, p: Onlooker, at: Spectacle, d: number): Gawp | undefined {
    let seen = this.seen.get(at.key);
    if (!seen) this.seen.set(at.key, (seen = { by: new Map() }));
    let l = seen.by.get(p.id);
    if (!l) {
      l = { looks: 0, from: 0, until: -Infinity, hops: 0, hopAt: -Infinity, side: 0 };
      seen.by.set(p.id, l);
    }
    if (d <= GAWP.reach && l.looks < GAWP.looks.length && t >= l.until + GAWP.rest) {
      l.looks++;
      l.from = t + d * GAWP.ripple;
      l.until = l.from + GAWP.lasts;
      // by the last look, one of them is wondering how long this is going to take
      if (l.looks === GAWP.looks.length && p.still) seen.clock ??= p.id;
    }
    if (d <= GAWP.close && p.still && l.hops < GAWP.hops && t >= l.hopAt + GAWP.hopEvery && l.looks > 0) {
      l.hops++;
      l.hopAt = t;
    }
    const looking = t >= l.from && t < l.until;
    const hopping = (t - l.hopAt) / GAWP.hopLasts;
    const hop = hopping >= 0 && hopping < 1 ? Math.sin(Math.PI * hopping) : 0;
    if (!looking && !hop) return undefined;
    const checking = looking && seen.clock === p.id && l.looks === GAWP.looks.length;
    return {
      yaw: turnTo(p, at, l),
      amount: looking && !checking ? (GAWP.looks[l.looks - 1] ?? 0) : 0,
      hop,
      close: d <= GAWP.close,
      clock: checking ? Math.min(1, Math.sin((Math.PI * (t - l.from)) / GAWP.lasts) * 1.8) : 0,
    };
  }
}
