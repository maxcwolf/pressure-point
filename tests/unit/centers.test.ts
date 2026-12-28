// Centers: each game is set in one, with its own building on the lot, its own weather and its own goals for each star.
import { beforeEach, describe, expect, it } from 'vitest';

import {
  CAMPAIGN,
  type CenterId,
  CENTERS,
  DAY_SECONDS,
  DAYS_PER_MONTH,
  DISCOMFORT_NOTICE,
  type GoalSpec,
  IDEAL_TEMP,
  OUTDOOR_BAND,
  plotFits,
  SANDBOX_PLOT,
} from '../../src/core/data';
import { lotWidth } from '../../src/core/land';
import { setSeed } from '../../src/core/random';
import { createContext, type SimContext } from '../../src/core/sim/context';
import { averagePatience, cureRate, objectiveFor } from '../../src/core/sim/goals';
import { Sim } from '../../src/core/sim/sim';
import { coldness, discomfort, hotness, indoorTemp, outdoorTemp } from '../../src/core/sim/warmth';
import { emptyLedger, emptyTally, newGame } from '../../src/core/state/game';
import type { GameState, Tally } from '../../src/core/state/types';
import { upgradeSave } from '../../src/core/state/upgrade';
import { importSave } from '../../src/storage/saves';
import { openCenter, runUntil } from './helpers';

/** A finished month with these figures. */
const month = (fields: Partial<Tally>) => ({
  ...emptyTally(),
  ...fields,
  ledger: emptyLedger(),
  reputation: 0,
  money: 0,
});

describe('the centers', () => {
  it('each have a building that fits its lot, and three stars of goals', () => {
    for (const c of Object.values(CENTERS)) {
      expect(plotFits(c.plot, lotWidth(c)), c.id).toBe(true);
      expect(c.goals, c.id).toHaveLength(3);
      for (const star of c.goals) expect(star.length, c.id).toBeGreaterThan(0);
    }
  });

  it('keep the sandbox exactly as it was before there were centers', () => {
    expect(CENTERS.sandbox.plot).toBe(SANDBOX_PLOT);
    expect(SANDBOX_PLOT).toEqual({ x0: 3, x1: 27, y0: 3, y1: 17, door: [14, 15] });
    const { sim } = openCenter(1);
    expect(sim.objectives().map((o) => o.label)).toEqual(['Heal 8 guests (0/8)', 'Reach 40% reputation']);
    sim.s.stars = 2;
    expect(sim.objectives().map((o) => o.label)).toEqual([
      'Heal 80 guests (0/80)',
      'Reach 80% reputation',
      'Have $120,000 in the bank',
    ]);
  });

  it("start a game with the center's money, and remember the center", () => {
    expect(newGame().center).toBe('sandbox');
    const s = newGame('willow');
    expect(s.center).toBe('willow');
    expect(s.money).toBe(CENTERS.willow.startMoney);
  });
});

describe('the weather, center by center', () => {
  /** Every day of a calendar year at a center: the weather outside, and indoors with nothing to warm or cool it. */
  const year = (id: CenterId) =>
    Array.from({ length: 12 * DAYS_PER_MONTH }, (_, day) => {
      const outside = outdoorTemp(CENTERS[id].climate, day);
      return { outside, inside: indoorTemp(outside) };
    });
  /** Whether it is cold or hot enough indoors for guests and staff to mind. */
  const minded = (inside: number) => discomfort(inside) >= DISCOMFORT_NOTICE;
  /** Whether a center's year ever calls for heating, or for cooling. */
  const callsFor = (id: CenterId) => ({
    heating: year(id).some((d) => minded(d.inside) && d.inside < IDEAL_TEMP),
    cooling: year(id).some((d) => minded(d.inside) && d.inside > IDEAL_TEMP),
  });
  /** How uncomfortable indoors gets on a center's coldest day and on its hottest. */
  const worst = (id: CenterId) => ({
    cold: Math.max(...year(id).map((d) => coldness(d.inside))),
    hot: Math.max(...year(id).map((d) => hotness(d.inside))),
  });

  it('keeps Willow Lane mild all year, indoors and out', () => {
    for (const { outside, inside } of year('willow')) {
      expect(discomfort(inside)).toBeLessThan(DISCOMFORT_NOTICE);
      expect(Math.abs(outside - IDEAL_TEMP)).toBeLessThanOrEqual(OUTDOOR_BAND);
    }
  });

  it('gives every center after Willow Lane days that someone minds, indoors and out', () => {
    for (const id of CAMPAIGN.slice(1)) {
      expect(
        year(id).some((d) => minded(d.inside)),
        id,
      ).toBe(true);
      expect(
        year(id).some((d) => Math.abs(d.outside - IDEAL_TEMP) > OUTDOOR_BAND),
        id,
      ).toBe(true);
    }
  });

  it('calls only for heating at The Exchange and High Pines, and for both at the Boardwalk and the Orchard', () => {
    expect(callsFor('exchange')).toEqual({ heating: true, cooling: false });
    expect(callsFor('highpines')).toEqual({ heating: true, cooling: false });
    expect(callsFor('boardwalk')).toEqual({ heating: true, cooling: true });
    expect(callsFor('orchard')).toEqual({ heating: true, cooling: true });
  });

  it("makes The Orchard Estate's coldest and hottest days harder than the Boardwalk's", () => {
    const orchard = worst('orchard');
    const boardwalk = worst('boardwalk');
    expect(orchard.cold).toBeGreaterThan(boardwalk.cold);
    expect(orchard.hot).toBeGreaterThan(boardwalk.hot);
  });
});

describe('a game in a smaller building', () => {
  /** A Willow Lane game with the bare minimum built inside its walls, and staff hired. */
  function willowCenter(): Sim {
    setSeed(4);
    const sim = new Sim(newGame('willow'));
    sim.s.money = 100_000;
    /** Build a finished room with its furniture. */
    const room = (type: 'consult' | 'massage', rect: object, door: object, items: [string, number, number][]) => {
      const r = sim.createRoom(type, rect as never, door as never);
      for (const [t, x, y] of items)
        expect(sim.placeItem(t as never, x, y, 0, { free: true, roomId: r.id }), t).not.toBeNull();
      sim.finishRoom(r);
    };
    expect(sim.placeItem('reception_desk', 14, 13, 0)).not.toBeNull();
    room('consult', { x: 7, y: 8, w: 4, h: 4 }, { x: 10, y: 10, dx: 1, dy: 0 }, [
      ['consult_desk', 8, 9],
      ['cabinet', 7, 11],
    ]);
    room('massage', { x: 18, y: 8, w: 4, h: 4 }, { x: 19, y: 11, dx: 0, dy: 1 }, [
      ['massage_table', 19, 8],
      ['oil_trolley', 21, 8],
    ]);
    for (const role of ['receptionist', 'consultant', 'therapist'] as const) {
      const best = sim.s.candidates.filter((c) => c.role === role).sort((a, b) => b.skill - a.skill)[0];
      expect(best && sim.hire(best.id), role).toBeTruthy();
    }
    return sim;
  }

  it('only lets things be built inside its own walls', () => {
    const sim = new Sim(newGame('willow'));
    // inside the sandbox's building, but outside Willow Lane's
    expect(sim.world.canPlaceItem('bench', 4, 10, 0).reason).toMatch(/inside the building/);
    expect(sim.world.canPlaceItem('bench', 12, 12, 0).ok).toBe(true);
    expect(sim.world.inside(SANDBOX_PLOT.x0, SANDBOX_PLOT.y0)).toBe(false);
  });

  it('brings guests in through its own door, and heals them', () => {
    const sim = willowCenter();
    runUntil(sim, () => sim.s.stats.healed >= 3, 900);
    const { door, y1 } = CENTERS.willow.plot;
    expect(sim.world.connected()).toBe(true);
    // everyone indoors is inside the walls
    for (const g of sim.s.guests) {
      if (g.ty <= y1) expect(sim.world.inside(Math.floor(g.x), Math.floor(g.y)) || door.includes(g.tx)).toBe(true);
    }
  });

  it('works toward its own goals', () => {
    const sim = willowCenter();
    expect(sim.objectives().map((o) => o.label)).toEqual(['Heal 5 guests (0/5)', 'Reach 35% reputation']);
    runUntil(sim, () => sim.s.stars >= 1, 2400);
    expect(sim.objectives().map((o) => o.label)[1]).toBe('Have a Massage Suite of prestige 2');
  });
});

describe('saves', () => {
  /** An exported save file for a game. */
  const file = (s: object) => JSON.stringify({ format: 'pressure-point-save', name: 'A test', savedAt: 1, state: s });
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    globalThis.localStorage = {
      /** Read a stored value, or null if there is none. */
      getItem: (k: string) => store.get(k) ?? null,
      /** Store a value. */
      setItem: (k: string, v: string) => void store.set(k, v),
      /** Forget a stored value. */
      removeItem: (k: string) => void store.delete(k),
    } as Storage;
  });

  it('from before centers load as sandbox games', () => {
    const old = JSON.parse(JSON.stringify(newGame())) as Record<string, any>;
    delete old.center;
    delete old.stats.healedBy;
    delete old.stats.emergencies;
    delete old.stats.lastQuit;
    upgradeSave(old as GameState);
    expect(old).toMatchObject({ center: 'sandbox', stats: { healedBy: {}, emergencies: 0, lastQuit: -1 } });
    expect(typeof importSave(file({ ...newGame(), center: undefined }))).toBe('object');
  });

  it('from before the mushrooms were counted start the counts at nothing', () => {
    const old = JSON.parse(JSON.stringify(newGame('willow'))) as Record<string, any>;
    delete old.stats.busted;
    delete old.stats.mushroomSales;
    upgradeSave(old as GameState);
    expect(old).toMatchObject({ stats: { busted: 0, mushroomSales: 0 } });
  });

  it('from a center this version does not know are refused', () => {
    expect(importSave(file({ ...newGame(), center: 'atlantis' as CenterId }))).toBe('invalid');
    expect(typeof importSave(file(newGame('willow')))).toBe('object');
  });
});

describe('each kind of goal', () => {
  let ctx: SimContext;
  beforeEach(() => {
    setSeed(1);
    ctx = createContext(newGame());
  });
  /** The objective for a goal in the current game. */
  const check = (goal: GoalSpec) => objectiveFor(ctx, goal);

  it('counts guests healed, in all or by one discipline', () => {
    ctx.s.stats.healed = 7;
    ctx.s.stats.healedBy = { acupuncture: 2 };
    expect(check({ kind: 'healed', count: 5 })).toEqual({ label: 'Heal 5 guests (5/5)', done: true, progress: 7 / 5 });
    expect(check({ kind: 'healed', count: 4, discipline: 'acupuncture' })).toMatchObject({
      label: 'Heal 4 guests with acupuncture (2/4)',
      done: false,
      progress: 0.5,
    });
  });

  it('counts the bank balance after any loan, so borrowing cannot buy a star', () => {
    ctx.s.money = 60000;
    expect(check({ kind: 'balance', amount: 50000 })).toEqual({
      label: 'Have $50,000 in the bank',
      done: true,
      progress: 60000 / 50000,
    });
    ctx.s.loan = 20000;
    expect(check({ kind: 'balance', amount: 50000 })).toEqual({
      label: 'Have $50,000 in the bank, after your loan',
      done: false,
      progress: 40000 / 50000,
    });
    ctx.s.money = 10000;
    expect(check({ kind: 'balance', amount: 50000 }).progress).toBe(0);
  });

  it('judges the cure rate over this month or the last one, once enough guests count, with those sent home against it', () => {
    expect(cureRate(emptyTally())).toBeNull();
    expect(cureRate({ ...emptyTally(), healed: 8, failed: 2 })).toBe(80);
    expect(cureRate({ ...emptyTally(), healed: 8, failed: 1, sent: 1 })).toBe(80);
    expect(cureRate({ ...emptyTally(), healed: 8, failed: 0, sent: 8 })).toBe(50);
    expect(cureRate({ ...emptyTally(), healed: 5, sent: 4 })).toBeNull();
    expect(averagePatience({ ...emptyTally(), waitCount: 10, patienceTotal: 10 * 45 })).toBe(45);
    expect(averagePatience({ ...emptyTally(), waitCount: 9, patienceTotal: 9 * 45 })).toBeNull();
    // months from before patience was kept do not count
    const before = { ...emptyTally(), waitCount: 10 };
    delete before.patienceTotal;
    expect(averagePatience(before)).toBeNull();
    ctx.s.tally = { ...emptyTally(), healed: 6, failed: 4 };
    ctx.s.months = [month({ healed: 9, failed: 1, waitCount: 10, patienceTotal: 10 * 60 })];
    expect(check({ kind: 'cureRate', percent: 85 })).toMatchObject({
      label: 'Heal 85% of guests treated or sent home in a month, of 10 or more',
      done: true,
      detail: 'This month: 6 of 10 (60%). Last month: 9 of 10 (90%)',
    });
    expect(check({ kind: 'cureRate', percent: 95 })).toMatchObject({ done: false });
    // a month of sending the hard cases home is no way to the rate
    ctx.s.months = [month({ healed: 9, failed: 1, sent: 5 })];
    expect(check({ kind: 'cureRate', percent: 85 })).toMatchObject({ done: false });
  });

  it('asks for so many guests healed in a month who waited no longer than so many days on average', () => {
    const goal: GoalSpec = { kind: 'monthHeals', count: 10, days: 5 };
    ctx.s.tally = { ...emptyTally(), healed: 4, waitCount: 5, waitTotal: 5 * 2 * DAY_SECONDS };
    expect(check(goal)).toEqual({
      label: 'Heal 10 guests in a month, waiting 5 days or less on average',
      done: false,
      progress: 0.4,
      detail: 'This month: 4 healed, waiting 2.0 days',
    });
    // a month with the heals but too long a wait falls short by the wait
    ctx.s.months = [month({ healed: 12, waitCount: 12, waitTotal: 12 * 10 * DAY_SECONDS })];
    expect(check(goal)).toMatchObject({ done: false, progress: 0.5 });
    expect(check(goal).detail).toBe('This month: 4 healed, waiting 2.0 days. Last month: 12 healed, waiting 10.0 days');
    // and one with both is met
    ctx.s.months = [month({ healed: 12, waitCount: 14, waitTotal: 14 * 4 * DAY_SECONDS })];
    expect(check(goal)).toMatchObject({ done: true, progress: 1 });
  });

  it('asks for so many guests healed in a month with nobody put off by the prices', () => {
    const goal: GoalSpec = { kind: 'fairMonth', count: 30 };
    ctx.s.prices = { swedish: 1.3 };
    ctx.s.tally = { ...emptyTally(), healed: 12 };
    expect(check(goal)).toEqual({
      label: 'Heal 30 guests in a month with nobody put off by the prices, charging above standard prices',
      done: false,
      progress: 0.4,
      detail: 'This month: 12 healed, 0 put off by the prices',
    });
    // a month with the heals but someone priced out counts for nothing
    ctx.s.months = [month({ healed: 40, priced: 2 })];
    expect(check(goal)).toMatchObject({ done: false, progress: 0.4 });
    expect(check(goal).detail).toBe(
      'This month: 12 healed, 0 put off by the prices. Last month: 40 healed, 2 put off by the prices',
    );
    ctx.s.tally.priced = 1;
    expect(check(goal)).toMatchObject({ done: false, progress: 0 });
    // and one with both is met
    ctx.s.months = [month({ healed: 30 })];
    expect(check(goal)).toMatchObject({ done: true, progress: 1 });
    // but not at standard prices, which put nobody off anyway
    ctx.s.prices = {};
    expect(check(goal)).toMatchObject({ done: false, progress: 0 });
  });

  it('counts mushroom finds and takings', () => {
    expect(check({ kind: 'busted', count: 1 })).toMatchObject({
      label: 'Have the inspector find the mushrooms (0/1)',
      done: false,
    });
    ctx.s.stats.busted = 1;
    expect(check({ kind: 'busted', count: 1 })).toMatchObject({ done: true, progress: 1 });
    ctx.s.stats.mushroomSales = 250;
    expect(check({ kind: 'mushroomSales', amount: 1000 })).toEqual({
      label: 'Take $1,000 from mushroom sales',
      done: false,
      progress: 0.25,
    });
    ctx.s.stats.mushroomSales = 1000;
    expect(check({ kind: 'mushroomSales', amount: 1000 }).done).toBe(true);
  });

  it('counts emergencies seen through and days without anyone quitting', () => {
    ctx.s.stats.emergencies = 1;
    expect(check({ kind: 'emergencies', count: 1 })).toMatchObject({
      label: 'See an emergency through (1/1)',
      done: true,
    });
    expect(check({ kind: 'emergencies', count: 2 }).label).toBe('See 2 emergencies through (1/2)');
    ctx.s.day = 50;
    expect(check({ kind: 'noQuits', days: 30 })).toMatchObject({ done: true });
    ctx.s.stats.lastQuit = 40;
    expect(check({ kind: 'noQuits', days: 30 })).toMatchObject({
      label: 'Go 30 days without anyone quitting (10/30)',
      done: false,
    });
  });

  it('looks for a finished room at the prestige asked for', () => {
    const { sim, s, massage } = openCenter(1);
    const game = createContext(s);
    const goal: GoalSpec = { kind: 'prestige', room: 'massage', level: 2 };
    const level = sim.prestige(massage);
    expect(objectiveFor(game, goal)).toMatchObject({ label: 'Have a Massage Suite of prestige 2', done: level >= 2 });
    expect(objectiveFor(game, { ...goal, level: 6 })).toMatchObject({ done: false, progress: level / 6 });
    // a blueprint does not count
    massage.done = false;
    expect(objectiveFor(game, goal)).toMatchObject({ done: false, progress: 0 });
  });
});

describe('the counts behind the goals', () => {
  it('note who healed whom and when someone last quit', () => {
    const { sim, s, therapist } = openCenter(2);
    runUntil(sim, () => s.stats.healed >= 2, 900);
    expect(s.stats.healedBy.massage).toBe(s.stats.healed);
    therapist.morale = 0;
    therapist.unhappyT = 1000;
    runUntil(sim, () => therapist.state === 'leaving', 60);
    expect(s.stats.lastQuit).toBeGreaterThan(0);
    expect(s.stats.lastQuit).toBeLessThanOrEqual(s.day);
  });
});
