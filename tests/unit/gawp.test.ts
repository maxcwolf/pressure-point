// The Gawp: who looks at a spectacle, when, how often and how much.
import { describe, expect, it } from 'vitest';

import { Gawkers, GAWP, type Gawp, type Onlooker, type Spectacle } from '../../src/render/gawp';

/** Someone standing in the corridor, facing down the map (+y). */
const at = (id: number, x: number, y = 0, o: Partial<Onlooker> = {}): Onlooker => ({
  id,
  x,
  y,
  zone: 0,
  facing: 0,
  still: true,
  ...o,
});
/** A runner at a spot. */
const runner = (x: number, y = 0, zone = 0): Spectacle => ({ key: 'run-9', x, y, zone });

/** Play so many seconds, with a spectacle that may move, noting how each person looks at each step. */
function play(people: Onlooker[], where: (t: number) => Spectacle | undefined, seconds: number) {
  const gawkers = new Gawkers();
  const frames: { t: number; by: ReadonlyMap<number, Gawp> }[] = [];
  for (let i = 0; i * 0.05 < seconds; i++) {
    const t = i * 0.05;
    const x = where(t);
    frames.push({ t, by: gawkers.update(t, x ? [x] : [], people) });
  }
  /** How one of them looked at each step. */
  const of = (id: number) => frames.map((f) => ({ t: f.t, ...f.by.get(id) }));
  /** How far each separate look someone had turned them. */
  const looks = (id: number) =>
    of(id)
      .map((f) => f.amount ?? 0)
      .filter((a, i, all) => a > 0 && !all[i - 1]);
  /** How many times someone hopped back. */
  const hops = (id: number) => of(id).filter((f, i, all) => (f.hop ?? 0) > 0 && !all[i - 1]?.hop).length;
  /** When someone first looked. */
  const first = (id: number) => of(id).find((f) => (f.amount ?? 0) > 0)?.t ?? Infinity;
  return { of, looks, hops, first };
}

describe('the Gawp', () => {
  it('ripples down the line, nearest first, and reaches nobody far off or in another room', () => {
    const p = play([at(1, 1), at(2, 3), at(3, 5), at(4, 9), at(5, 1, 0, { zone: 7 })], () => runner(0), 2);
    expect(p.first(1)).toBeLessThan(p.first(2));
    expect(p.first(2)).toBeLessThan(p.first(3));
    expect(p.first(3)).toBeLessThan(1);
    expect(p.first(4)).toBe(Infinity);
    expect(p.first(5)).toBe(Infinity);
  });

  it('follows a runner past, and faces front as soon as they are out of sight', () => {
    // past in front of them, from their right to their left
    const p = play([at(1, 0)], (t) => runner(-6 + t * 4, 2), 3.5);
    const seen = p.of(1).filter((f) => f.amount);
    expect(seen[0]?.yaw).toBeLessThan(-0.9);
    expect(seen.at(-1)?.yaw).toBeGreaterThan(0.9);
    const gone = p.of(1).find((f) => -6 + f.t * 4 > 6.2);
    expect(gone?.amount).toBeUndefined();
  });

  it('keeps looking over the same shoulder as a runner passes behind', () => {
    const p = play([at(1, 0)], (t) => runner(3 - t * 4, -2), 1.5);
    const seen = p.of(1).filter((f) => f.amount);
    expect(seen.length).toBeGreaterThan(5);
    const flips = seen.filter((f, i) => i > 0 && Math.abs((f.yaw ?? 0) - (seen[i - 1]?.yaw ?? 0)) > 2);
    expect(flips.length).toBeLessThanOrEqual(1);
  });

  it('is worth less each time, and by the fourth look nothing: one guest checks the time over it', () => {
    const p = play([at(1, 2), at(2, 3), at(3, 4)], () => runner(0), 60);
    const checking = [1, 2, 3].filter((id) => p.of(id).some((f) => (f.clock ?? 0) > 0.9));
    expect(checking).toHaveLength(1);
    for (const id of [1, 2, 3])
      expect(p.looks(id)).toEqual(checking.includes(id) ? GAWP.looks.slice(0, -1) : [...GAWP.looks]);
    // and nobody looks for the rest of the minute
    expect(p.of(2).filter((f) => f.t > 30 && f.amount)).toEqual([]);
  });

  it('has only the front row hop back, twice at most, and nobody walking by', () => {
    const p = play([at(1, 1), at(2, 3), at(3, -1, 0, { still: false })], () => runner(0), 30);
    expect(p.hops(1)).toBe(GAWP.hops);
    expect(p.hops(2)).toBe(0);
    expect(p.hops(3)).toBe(0);
    expect(p.of(1).some((f) => f.close)).toBe(true);
    expect(p.of(2).some((f) => f.close)).toBe(false);
  });

  it('starts afresh for the next spectacle', () => {
    const gawkers = new Gawkers();
    for (let t = 0; t < 40; t += 0.05) gawkers.update(t, [runner(0)], [at(1, 2)]);
    expect(gawkers.update(40, [runner(0)], [at(1, 2)]).size).toBe(0);
    gawkers.update(41, [], [at(1, 2)]);
    gawkers.update(42, [runner(0)], [at(1, 2)]);
    expect(gawkers.update(42.5, [runner(0)], [at(1, 2)]).get(1)?.amount).toBe(1);
  });
});
