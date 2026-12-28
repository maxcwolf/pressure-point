// Which discipline guests come for: popularity, following, the finest room and training, and what the panel says.
import { describe, expect, it } from 'vitest';

import {
  CAPACITY_ARRIVALS,
  centerOf,
  conditionOf,
  CONDITIONS,
  CONSULT_FEEDS,
  DAY_SECONDS,
  DISCIPLINES,
  FOLLOWING,
  followingPull,
  GUEST_CAP,
  ITEMS,
  LINE_PUT_OFF,
  MODALITIES,
  modalityLabel,
} from '../../src/core/data';
import type { Discipline, Modality } from '../../src/core/data/types';
import { modalityAdvice, postingAdvice, unfedAdvice, untrainedAdvice } from '../../src/core/sim/advisor';
import { admitGuests, type ArrivalPace, guestCap, guestsCounted, spawnGuest } from '../../src/core/sim/arrivals';
import { makeCall } from '../../src/core/sim/calls';
import { slotFree } from '../../src/core/sim/careers';
import type { SimContext } from '../../src/core/sim/context';
import { createContext } from '../../src/core/sim/context';
import {
  capacity,
  capacityArrivals,
  chooseCondition,
  type DisciplineDemand,
  fadeFollowing,
  followingOf,
  followVisit,
  lineArrivals,
  lineFactor,
  onOffer,
  seasonal,
  unfedStations,
} from '../../src/core/sim/demand';
import { pickStation } from '../../src/core/sim/lines';
import { nextInLine } from '../../src/core/sim/stations';
import { leftForSpecialist } from '../../src/core/sim/treatments';
import { newGame } from '../../src/core/state/game';
import type { GameState, Guest, Item } from '../../src/core/state/types';
import { upgradeSave } from '../../src/core/state/upgrade';
import { must } from '../../src/core/util';
import {
  capacityNote,
  demandAdvice,
  followingWord,
  gapNote,
  limitNote,
  lineWord,
  paceNote,
  popularityWord,
  times,
} from '../../src/ui/lib/demand';
import { calendarTip } from '../../src/ui/lib/seasons';
import {
  addAcupuncture,
  addReiki,
  addSound,
  buildRoom,
  hire,
  LAYOUT,
  openCenter,
  run,
  runUntil,
  toasts,
} from './helpers';

/** The game's own context, for calling the simulation directly. */
const ctxOf = (c: { sim: unknown }) => (c.sim as { ctx: SimContext }).ctx;
/** Every technique of a discipline. */
const modsOf = (d: Discipline) => (Object.keys(MODALITIES) as Modality[]).filter((m) => MODALITIES[m].discipline === d);

/**
 * A center with a Massage Suite and a Sound Bath Studio, everyone trained in everything, at the first star, and if
 * asked, the Stretch Rack that puts Sports Massage on offer.
 */
function twoRooms(rack = false) {
  const c = openCenter(1);
  c.s.stars = 1;
  if (rack && !c.sim.placeItem('stretch_rack', 14, 7, 0)) throw new Error('no room for a Stretch Rack');
  addSound(c.sim);
  const healer = hire(c.sim, 'healer');
  c.therapist.quals = modsOf('massage');
  healer.quals = modsOf('sound');
  return { ...c, healer, ctx: ctxOf(c) };
}

/** A second massage table in the Massage Suite, beside the first. */
function addMassageTable(c: ReturnType<typeof twoRooms>) {
  for (let y = 5; y <= 8; y++)
    for (let x = 11; x <= 14; x++)
      for (let rot = 0; rot < 4; rot++)
        if (c.sim.world.canPlaceItem('massage_table', x, y, rot).ok && c.sim.placeItem('massage_table', x, y, rot))
          return;
  throw new Error('no room for a second table');
}

/** The guest limit's terms as calibrated in balance-log entry 37. */
const CAP_NOW = { base: 4, station: 2, consult: 2 };

/** One discipline's row of the demand. */
const row = (rows: DisciplineDemand[], d: Discipline) => rows.find((r) => r.discipline === d);

describe('which discipline guests come for', () => {
  it('goes by popularity, all else equal', () => {
    const c = twoRooms(true);
    c.s.following = { massage: 40, sound: 40 };
    const rows = c.sim.demand();
    const massage = row(rows, 'massage');
    const sound = row(rows, 'sound');
    expect(massage && sound).toBeTruthy();
    if (!massage || !sound) return;
    // the rooms and the local favourites aside, it is popularity that tells them apart
    /** Its pull without its room or the local favourites. */
    const plain = (r: DisciplineDemand) => r.pull / r.room.pull / r.flavour;
    expect(plain(sound) / plain(massage)).toBeCloseTo(DISCIPLINES.sound.popularity / DISCIPLINES.massage.popularity, 5);
    expect(massage.share + sound.share).toBeCloseTo(1, 5);
  });

  it('comes more for a discipline with a bigger following', () => {
    const c = twoRooms(true);
    c.s.following = { massage: 40, sound: 0 };
    const quiet = row(c.sim.demand(), 'sound')?.share ?? 0;
    c.s.following.sound = 80;
    const famous = row(c.sim.demand(), 'sound')?.share ?? 0;
    expect(famous).toBeGreaterThan(quiet * 1.5);
    expect(row(c.sim.demand(), 'sound')?.followed).toBe(followingPull(80));
  });

  it('comes only for what someone is trained in, and says what nobody is', () => {
    const c = twoRooms();
    const trained = row(c.sim.demand(), 'sound');
    c.healer.quals = ['sound'];
    const untrained = row(c.sim.demand(), 'sound');
    expect(trained?.training).toBe(1);
    // nobody comes for the conditions nobody is trained in, so the discipline draws as many fewer
    expect(untrained?.training).toBeCloseTo((untrained?.offered ?? 0) / (untrained?.conditions ?? 1), 5);
    expect(untrained?.training).toBeGreaterThan(0);
    expect(untrained?.training).toBeLessThan(1);
    expect(untrained?.untrained).toEqual(['forks']);
    expect(untrained?.share ?? 1).toBeLessThan(trained?.share ?? 0);
  });

  it('picks a discipline by its pull, then a condition within it', () => {
    const c = twoRooms();
    const first = chooseCondition(c.ctx, 0, 0);
    const last = chooseCondition(c.ctx, 0.9999, 0.9999);
    /** The discipline that treats a condition. */
    const disciplineOf = (id: string) =>
      MODALITIES[CONDITIONS.find((x) => x.id === id)?.modality ?? 'swedish'].discipline;
    expect(disciplineOf(first)).toBe('massage');
    expect(disciplineOf(last)).toBe('sound');
  });

  it('never sends a guest for a condition nobody on the payroll is trained to treat', () => {
    const c = twoRooms();
    c.therapist.quals = [DISCIPLINES.massage.base];
    c.healer.quals = [DISCIPLINES.sound.base];
    const missing = row(c.sim.demand(), 'massage')?.untrained ?? [];
    expect(missing.length).toBeGreaterThan(0);
    /** The techniques of the conditions chosen over a grid of rolls. */
    const chosen = () => {
      const seen = new Set<Modality>();
      for (let i = 0; i <= 40; i++)
        for (let j = 0; j <= 40; j++) seen.add(conditionOf(chooseCondition(c.ctx, i / 40, j / 40)).modality);
      return seen;
    };
    expect([...chosen()].sort()).toEqual([DISCIPLINES.massage.base, DISCIPLINES.sound.base].sort());
    // once someone is trained in one, its guests come
    const [learnt] = missing;
    if (!learnt) return;
    c.therapist.quals.push(learnt);
    expect(chosen()).toContain(learnt);
    expect(row(c.sim.demand(), 'massage')?.untrained).not.toContain(learnt);
  });

  it('lets nobody in for a technique nobody here is trained in, as the days go by', () => {
    const c = twoRooms();
    c.therapist.quals = [DISCIPLINES.massage.base];
    c.healer.quals = [DISCIPLINES.sound.base];
    const seen = new Set<Modality>();
    for (let i = 0; i < 60; i++) {
      run(c.sim, 10);
      for (const g of c.s.guests) if (!g.wave && !g.classDay) seen.add(conditionOf(g.condition).modality);
    }
    expect(c.s.stats.arrived).toBeGreaterThan(5);
    expect([...seen].every((m) => m === DISCIPLINES.massage.base || m === DISCIPLINES.sound.base)).toBe(true);
  });

  it('draws nobody to a discipline with nobody to give it, and says who would bring them', () => {
    const c = twoRooms();
    c.healer.state = 'leaving';
    const sound = row(c.sim.demand(), 'sound');
    expect(sound).toMatchObject({ offered: 0, training: 0, pull: 0, share: 0 });
    expect(Number.isFinite(sound?.flavour)).toBe(true);
    expect(row(c.sim.demand(), 'massage')?.share).toBe(1);
    if (sound)
      expect(demandAdvice(sound)).toBe(
        'Guests come for sound healing only once someone here can give it. A Sound Healer would bring them.',
      );
  });

  it('falls back to the plainest massage when nothing is on offer', () => {
    const c = openCenter(1);
    c.s.rooms = [];
    expect(conditionOf(chooseCondition(ctxOf(c), 0.5, 0.5)).modality).toBe(DISCIPLINES.massage.base);
  });

  it('falls back to the plainest massage when nobody on the payroll can treat anything', () => {
    const c = twoRooms();
    for (const st of c.s.staff) st.quals = [];
    for (const roll of [0, 0.5, 0.9999])
      expect(conditionOf(chooseCondition(c.ctx, roll, roll)).modality).toBe(DISCIPLINES.massage.base);
  });
});

/** Put a guest in a station's line, waiting, as if they had walked up to it. */
function lineUpAt(it: Item, g: Guest) {
  g.station = it.id;
  g.state = 'waiting';
  it.queue.push(g.id);
}

describe('a specialty item', () => {
  /** The techniques of the conditions chosen over a grid of rolls. */
  const chosen = (ctx: SimContext) => {
    const seen = new Set<Modality>();
    for (let i = 0; i <= 30; i++)
      for (let j = 0; j <= 30; j++) seen.add(conditionOf(chooseCondition(ctx, i / 30, j / 30)).modality);
    return seen;
  };

  it('puts its technique on offer only while it stands and someone at work is trained in it', () => {
    const c = twoRooms();
    c.therapist.quals = [DISCIPLINES.massage.base];
    // a Stretch Rack with nobody trained in Sports Massage draws nobody
    const rack = c.sim.placeItem('stretch_rack', 14, 7, 0);
    if (!rack) throw new Error('no room for a Stretch Rack');
    expect(row(c.sim.demand(), 'massage')?.untrained).toContain('sports');
    expect(chosen(c.ctx)).not.toContain('sports');
    // trained, and they come; broken, it still stands, and they still come
    c.therapist.quals.push('sports');
    expect(chosen(c.ctx)).toContain('sports');
    rack.wear = 100;
    expect(chosen(c.ctx)).toContain('sports');
    // away on a course, the only one trained is not here to give it
    c.therapist.state = 'training';
    expect(chosen(c.ctx)).not.toContain('sports');
    c.therapist.state = 'atPost';
    // trained, but with no Stretch Rack: nobody, and the panel says what would bring them
    c.sim.sellItem(rack.id);
    const massage = row(c.sim.demand(), 'massage');
    expect(massage?.unequipped).toEqual(['sports']);
    expect(chosen(c.ctx)).not.toContain('sports');
    if (massage)
      expect(demandAdvice({ ...massage, untrained: [] })).toBe(
        'A Stretch Rack in a Massage Suite would bring guests needing Sports massage, which your staff are trained in.',
      );
  });

  it('sends its guests to the room with the item, to whoever works there, trained or not', () => {
    const c = twoRooms();
    c.therapist.quals = [DISCIPLINES.massage.base];
    // a second suite with the Stretch Rack, and an untrained therapist kept to it
    const suite = buildRoom(c.sim, 'massage', LAYOUT.assess.rect, LAYOUT.assess.door, [
      ['massage_table', 20, 11],
      ['oil_trolley', 22, 11],
      ['stretch_rack', 22, 12],
    ]);
    const rackTable = c.s.items.find((it) => it.type === 'massage_table' && c.sim.world.roomOfItem(it) === suite);
    if (!rackTable) throw new Error('no table in the second suite');
    const untrained = hire(c.sim, 'therapist');
    untrained.quals = [DISCIPLINES.massage.base];
    untrained.rooms = [suite.id];
    // the one trained in Sports Massage, kept to the first suite, which has no rack
    c.therapist.quals.push('sports');
    c.therapist.rooms = [c.massage.id];
    runUntil(c.sim, () => rackTable.staffId === untrained.id && untrained.state === 'atPost', 120);
    const g = spawnGuest(c.ctx, 'stiff');
    if (!g) throw new Error('no guest');
    g.goal = 'treat';
    g.diagnosis = 1;
    expect(pickStation(c.ctx, g)).toBe(rackTable);
    // and the one kept there takes them, untrained, rather than leave them for a colleague who cannot come
    lineUpAt(rackTable, g);
    expect(nextInLine(c.ctx, rackTable)).toBe(g);
    // the room and the advisor name who would give it well
    const [gap] = c.sim.specialtyGaps(suite);
    expect(gap).toMatchObject({ modality: 'sports', item: 'stretch_rack', trained: [c.therapist] });
    if (gap)
      expect(gapNote(gap)).toBe(
        `Sports massage guests come for the Stretch Rack here, and while ${c.therapist.name}, who is trained in it, is busy in another room, whoever works here sees them untrained, and it goes badly. Assign ${c.therapist.name} to this room from their inspector.`,
      );
    const posting = `Sports massage guests come for the Stretch Rack in the Massage Suite 2, and while ${c.therapist.name}, who is trained in it, is busy in another room, whoever works there sees them untrained, and it goes badly. Assign ${c.therapist.name} to that room from their inspector.`;
    expect(postingAdvice(c.ctx)).toMatchObject({ text: posting, about: { kind: 'staff', id: c.therapist.id } });
    // and the Guests panel says it before the untrained techniques, the items and the line
    const massage = must(row(c.sim.demand(), 'massage'), 'a massage row');
    expect(demandAdvice({ ...massage, line: { waiting: 9, places: 1, factor: 0.5 } })).toBe(posting);
    // assigned there too, and there is nothing to say
    c.therapist.rooms = [c.massage.id, suite.id];
    expect(c.sim.specialtyGaps(suite)).toEqual([]);
    expect(postingAdvice(c.ctx)).toBe('');
    expect(row(c.sim.demand(), 'massage')?.gaps).toEqual([]);
  });

  it('has a guest passed over for a colleague seen all the same once that colleague is busy in a room without it', () => {
    const c = twoRooms();
    c.therapist.quals = [DISCIPLINES.massage.base];
    // a second suite with the Stretch Rack, the first without, and nobody kept to either
    const suite = buildRoom(c.sim, 'massage', LAYOUT.assess.rect, LAYOUT.assess.door, [
      ['massage_table', 20, 11],
      ['oil_trolley', 22, 11],
      ['stretch_rack', 22, 12],
    ]);
    const rackTable = must(
      c.s.items.find((it) => it.type === 'massage_table' && c.sim.world.roomOfItem(it) === suite),
      'a table in the second suite',
    );
    const plainTable = must(
      c.s.items.find((it) => it.type === 'massage_table' && c.sim.world.roomOfItem(it) === c.massage),
      'a table in the first suite',
    );
    const untrained = hire(c.sim, 'therapist');
    untrained.quals = [DISCIPLINES.massage.base];
    c.therapist.quals.push('sports');
    // each walked to a table, then free to work anywhere
    untrained.rooms = [suite.id];
    c.therapist.rooms = [c.massage.id];
    runUntil(c.sim, () => rackTable.staffId === untrained.id && plainTable.staffId === c.therapist.id, 120);
    untrained.rooms = [];
    c.therapist.rooms = [];
    const g = must(
      spawnGuest(
        c.ctx,
        must(
          CONDITIONS.find((x) => x.modality === 'sports'),
          'a sports ailment',
        ).id,
      ),
      'a guest',
    );
    Object.assign(g, { goal: 'treat', diagnosis: 1, patience: 100, health: 100 });
    lineUpAt(rackTable, g);
    // the one trained is busy at a table that cannot give it, so the line is not held for them, and the guest is seen
    expect(leftForSpecialist(c.ctx, untrained, g)).toBe(false);
    expect(nextInLine(c.ctx, rackTable)).toBe(g);
    runUntil(c.sim, () => g.state === 'served', 30);
    // free, they are waited for, and come to the table
    c.therapist.state = 'idle';
    c.therapist.post = 0;
    plainTable.staffId = 0;
    expect(leftForSpecialist(c.ctx, untrained, g)).toBe(true);
    // and the room says who to assign there, since either may work it
    expect(c.sim.specialtyGaps(suite)).toMatchObject([{ modality: 'sports', trained: [c.therapist] }]);
  });

  it('counts a machine that does the technique as its item', () => {
    for (const [machine, mod, room] of [
      ['stone_kiln', 'stone', 'massage'],
      ['octopus', 'cupping', 'acupuncture'],
      ['geode', 'crystal', 'reiki'],
    ] as const) {
      const c = twoRooms();
      c.s.stars = 3;
      const d = MODALITIES[mod].discipline;
      const role = DISCIPLINES[d].role;
      const trained = d === 'massage' ? c.therapist : hire(c.sim, role);
      trained.quals = [DISCIPLINES[d].base, mod];
      // the machine standing, and not the item: on offer, and nobody is asked to buy the item
      buildRoom(c.sim, room, { x: 22, y: 10, w: 4, h: 4 }, { x: 22, y: 12, dx: -1, dy: 0 }, [[machine, 24, 10]]);
      const kit = must(
        c.s.items.find((it) => it.type === machine),
        machine,
      );
      expect(onOffer(c.ctx, mod, true)).toBe(true);
      expect(row(c.sim.demand(), d)?.unequipped).not.toContain(mod);
      // and a guest for it waits for the one trained, who is free to run the machine
      const other = hire(c.sim, role);
      other.quals = [DISCIPLINES[d].base];
      const ailment = must(
        CONDITIONS.find((x) => x.modality === mod),
        mod,
      );
      const g = must(spawnGuest(c.ctx, ailment.id), 'a guest');
      g.goal = 'treat';
      expect(leftForSpecialist(c.ctx, other, g)).toBe(true);
      // and the advisor does not send anyone shopping for the item the machine stands in for
      const item = ITEMS[must(MODALITIES[mod].equipment, 'an item')].name;
      expect(modalityAdvice(c.ctx)).not.toContain(item);
      // sold, and with neither, the panel asks for the item
      c.sim.sellItem(kit.id);
      expect(onOffer(c.ctx, mod, true)).toBe(false);
      expect(row(c.sim.demand(), d)?.unequipped).toContain(mod);
      expect(modalityAdvice(c.ctx)).toContain(`needs a ${item}`);
    }
  });

  it('says nothing about a room while nobody at work is trained to use its item', () => {
    const c = twoRooms(true);
    c.therapist.quals = [DISCIPLINES.massage.base];
    c.therapist.rooms = [c.massage.id];
    expect(c.sim.specialtyGaps(c.massage)).toEqual([]);
    expect(postingAdvice(c.ctx)).toBe('');
  });
});

describe('what nobody here is trained in', () => {
  it('has the advisor say which guests stay away, and how to bring them in', () => {
    const c = twoRooms();
    c.therapist.quals = [DISCIPLINES.massage.base];
    expect(untrainedAdvice(c.ctx)).toMatch(
      /^Guests needing Deep Tissue massage and Sports massage stay away while nobody here is trained in them\. Build a Training Room and send Massage Therapists on the courses to bring them in\.$/,
    );
    // nothing to say once everyone is trained, or the training is under way
    c.therapist.quals = modsOf('massage');
    expect(untrainedAdvice(c.ctx)).toBe('');
    c.therapist.quals = [DISCIPLINES.massage.base];
    const [learning] = row(c.sim.demand(), 'massage')?.untrained ?? [];
    if (!learning) throw new Error('nothing to learn');
    c.therapist.quals = modsOf('massage').filter((m) => m !== learning);
    // an Expert, with room for every treatment of their own
    c.therapist.skill = 5;
    expect(untrainedAdvice(c.ctx)).not.toBe('');
    expect(untrainedAdvice(c.ctx)).toMatch(
      /^Guests needing .+ stay away while nobody here is trained in it\. .+ on the course to/,
    );
    c.therapist.training = { course: learning, progress: 0, seconds: 600, cost: 0 };
    expect(untrainedAdvice(c.ctx)).toBe('');
  });

  it('says nothing while nobody in the role has a qualification slot free to learn it', () => {
    const c = twoRooms();
    c.therapist.quals = [DISCIPLINES.massage.base];
    // a first rank, its one slot taken by a general course
    c.therapist.skill = 1;
    c.therapist.general = ['smudging'];
    expect(slotFree(c.therapist)).toBe(false);
    expect(untrainedAdvice(c.ctx)).toBe('');
  });

  it('counts only staff at work: someone away on a course or a house call cannot give it today', () => {
    const c = twoRooms();
    c.therapist.quals = [DISCIPLINES.massage.base];
    const [missing] = row(c.sim.demand(), 'massage')?.untrained ?? [];
    if (!missing) throw new Error('nothing missing');
    const colleague = hire(c.sim, 'therapist');
    colleague.quals = [DISCIPLINES.massage.base, missing];
    expect(row(c.sim.demand(), 'massage')?.untrained).not.toContain(missing);
    /** The techniques of the conditions chosen over a grid of rolls. */
    const chosen = () => {
      const seen = new Set<Modality>();
      for (let i = 0; i <= 30; i++)
        for (let j = 0; j <= 30; j++) seen.add(conditionOf(chooseCondition(c.ctx, i / 30, j / 30)).modality);
      return seen;
    };
    for (const [state, on, where] of [
      ['training', 'course', 'on a course'],
      ['away', 'call', 'out on a house call'],
    ] as const) {
      colleague.state = state;
      const massage = row(c.sim.demand(), 'massage');
      expect(massage?.untrained).toContain(missing);
      expect(massage?.away).toContainEqual({ modality: missing, name: colleague.name, on });
      expect(chosen()).not.toContain(missing);
      if (massage) expect(demandAdvice(massage)).toContain(`stay away while ${colleague.name} is ${where}.`);
      // they are coming back, so there is nothing to train
      expect(untrainedAdvice(c.ctx)).not.toContain(modalityLabel(missing));
    }
    // on a break, or idle between guests, they are still here to give it
    for (const state of ['onBreak', 'idle'] as const) {
      colleague.state = state;
      expect(row(c.sim.demand(), 'massage')?.untrained).not.toContain(missing);
    }
  });

  it('never has a house call ask for a technique nobody here is trained in', () => {
    const c = twoRooms();
    c.therapist.quals = [DISCIPLINES.massage.base];
    c.healer.quals = [DISCIPLINES.sound.base];
    const asked = new Set<Modality | undefined>();
    for (let i = 0; i < 200; i++) asked.add(makeCall(c.ctx)?.modality);
    expect([...asked]).toEqual([undefined]);
    const [second] = row(c.sim.demand(), 'massage')?.untrained ?? [];
    if (!second) return;
    c.therapist.quals.push(second);
    for (let i = 0; i < 200; i++) asked.add(makeCall(c.ctx)?.modality);
    expect([...asked].sort()).toEqual([DISCIPLINES.massage.base, second, undefined].sort());
  });
});

describe('a following', () => {
  /** A guest come for a condition of a discipline, waiting for their treatment unless they are still on their way. */
  const guestFor = (d: Discipline, goal: Guest['goal'] = 'treat') =>
    ({ condition: CONDITIONS.find((x) => MODALITIES[x.modality].discipline === d)?.id, goal }) as Guest;

  it('grows with each guest healed, less as it grows, and shrinks with each let down', () => {
    const c = twoRooms();
    c.s.following = {};
    expect(followingOf(c.s, 'sound')).toBe(FOLLOWING.start);
    followVisit(c.ctx, guestFor('sound'), 'healed');
    expect(c.s.following.sound).toBeCloseTo(FOLLOWING.start + FOLLOWING.heal * (1 - FOLLOWING.start / 100), 5);
    c.s.following.sound = 50;
    followVisit(c.ctx, guestFor('sound'), 'healed');
    expect(c.s.following.sound).toBe(50 + FOLLOWING.heal / 2);
    followVisit(c.ctx, guestFor('sound'), 'failed');
    expect(c.s.following.sound).toBe(50 + FOLLOWING.heal / 2 - FOLLOWING.fail);
    followVisit(c.ctx, guestFor('sound'), 'stormed');
    expect(c.s.following.sound).toBe(50 + FOLLOWING.heal / 2 - FOLLOWING.fail - FOLLOWING.walkout);
    // a guest put off by the price, or fed up at the desk before their treatment, says nothing about the treatment
    followVisit(c.ctx, guestFor('sound'), 'priced');
    followVisit(c.ctx, guestFor('sound', 'reception'), 'stormed');
    expect(c.s.following.sound).toBe(50 + FOLLOWING.heal / 2 - FOLLOWING.fail - FOLLOWING.walkout);
  });

  it('fades by a twentieth over a month with nobody treated, and not on a day someone is', () => {
    const c = twoRooms();
    c.s.following = { massage: 50, sound: 50 };
    for (let day = 0; day < 30; day++) {
      followVisit(c.ctx, guestFor('sound'), 'failed');
      c.s.following.sound = 50;
      fadeFollowing(c.ctx);
    }
    expect(c.s.following.massage).toBeCloseTo(50 * (1 - FOLLOWING.fade / 30) ** 30, 5);
    expect(c.s.following.massage).toBeCloseTo(47.5, 0);
    expect(c.s.following.sound).toBe(50);
    // a guest who gave up before their treatment was not treated
    followVisit(c.ctx, guestFor('sound'), 'stormed');
    fadeFollowing(c.ctx);
    expect(c.s.following.sound).toBeLessThan(50 - FOLLOWING.walkout);
  });

  it('holds its own with fewer heals than failures from nothing, but needs more as it grows', () => {
    /** Where a following goes after one guest healed and one failed, at some healing rate, over many guests. */
    const settle = (rate: number, from: number) => {
      const c = twoRooms();
      c.s.following = { sound: from };
      for (let i = 0; i < 400; i++) followVisit(c.ctx, guestFor('sound'), (i * rate) % 1 < rate ? 'healed' : 'failed');
      return c.s.following.sound ?? 0;
    };
    expect(settle(0.45, 0)).toBeGreaterThan(5);
    expect(settle(0.45, 80)).toBeLessThan(40);
    expect(settle(0.75, 20)).toBeGreaterThan(60);
  });

  it('starts with massage known, and anything new with a little', () => {
    expect(newGame().following).toEqual({ massage: FOLLOWING.established });
    expect(followingOf(newGame(), 'reiki')).toBe(FOLLOWING.start);
  });

  it('carries on in an older save as if every discipline it had a room for were known', () => {
    const c = twoRooms();
    const old = JSON.parse(JSON.stringify(c.s)) as Partial<GameState>;
    delete old.following;
    upgradeSave(old as GameState);
    const s = old as GameState;
    expect(s.following).toEqual({ massage: FOLLOWING.established, sound: FOLLOWING.established });
  });

  it('is kept in play as its guests are treated', () => {
    const c = twoRooms();
    c.s.following = { massage: 40 };
    c.s.open = true;
    runUntil(c.sim, () => (c.s.stats.healedBy.sound ?? 0) > 0, 1500);
    expect(c.s.following.sound).toBeDefined();
  });
});

describe('how many guests arrive', () => {
  it('rises with each staffed treatment station past the first, a table for each practitioner and the mats they play', () => {
    const c = twoRooms();
    // one table and its therapist, and a Sound Healer playing the studio's two mats
    expect(capacity(c.ctx)).toEqual({
      stations: 3,
      by: { massage: 1, sound: 2 },
      away: 0,
      idle: 0,
      consults: 1,
      fed: 3,
      machines: [],
    });
    expect(capacityArrivals(capacity(c.ctx))).toBeCloseTo(1.24, 5);
    // a room with nobody to work in it brings nobody
    c.healer.state = 'leaving';
    expect(capacity(c.ctx)).toMatchObject({ stations: 1, by: { massage: 1 }, idle: 2, fed: 1 });
    expect(capacityArrivals(capacity(c.ctx))).toBe(1);
  });

  it('counts a second table only with a second practitioner to work it', () => {
    const c = twoRooms();
    addMassageTable(c);
    expect(capacity(c.ctx)).toMatchObject({ stations: 3, idle: 1 });
    hire(c.sim, 'therapist');
    expect(capacity(c.ctx)).toMatchObject({ stations: 4, by: { massage: 2, sound: 2 }, idle: 0 });
  });

  it('leaves out a station while its practitioner is away on a course or a house call', () => {
    const c = twoRooms();
    c.therapist.state = 'training';
    expect(capacity(c.ctx)).toMatchObject({ stations: 2, by: { sound: 2 }, away: 1, idle: 0 });
    c.therapist.state = 'away';
    expect(capacity(c.ctx)).toMatchObject({ stations: 2, away: 1 });
    // a break is part of the work
    c.therapist.state = 'onBreak';
    expect(capacity(c.ctx)).toMatchObject({ stations: 3, away: 0 });
  });

  it('draws for no more stations than the Consultation Rooms can keep in guests', () => {
    const c = twoRooms();
    addMassageTable(c);
    hire(c.sim, 'therapist');
    addAcupuncture(c.sim);
    hire(c.sim, 'acupuncturist');
    addReiki(c.sim);
    hire(c.sim, 'practitioner');
    // four tables and the mats, and one Consultant: four stations' worth draw
    expect(CONSULT_FEEDS).toBe(4);
    expect(capacity(c.ctx)).toMatchObject({ stations: 6, consults: 1, fed: 4 });
    expect(capacityArrivals(capacity(c.ctx))).toBeCloseTo(1.36, 5);
    c.consultant.state = 'leaving';
    expect(capacity(c.ctx)).toMatchObject({ stations: 6, consults: 0, fed: 0 });
  });

  describe('and says so when they cannot', () => {
    /** Six staffed stations and one Consultant, as above: two of them draw nobody. */
    function sixStations() {
      const c = twoRooms();
      addMassageTable(c);
      hire(c.sim, 'therapist');
      addAcupuncture(c.sim);
      hire(c.sim, 'acupuncturist');
      addReiki(c.sim);
      hire(c.sim, 'practitioner');
      return c;
    }

    it('in the advisor: another Consultation Room would let them draw, and another treatment room would not', () => {
      const c = sixStations();
      expect(unfedStations(capacity(c.ctx))).toBe(2);
      expect(unfedAdvice(c.ctx)).toBe(
        '2 staffed treatment stations draw no guests: every guest sees a Wellness Consultant first, and each Consultation Room keeps only 4 stations in guests. Another Consultation Room with a Wellness Consultant would let them draw, and let more in at once; another treatment room would draw nobody more.',
      );
      expect(c.sim.advice()).toBe(unfedAdvice(c.ctx));
    });

    it('asking for a Consultant first for a Consultation Room standing without one', () => {
      const c = sixStations();
      buildRoom(c.sim, 'consult', LAYOUT.training.rect, LAYOUT.training.door, [
        ['consult_desk', 6, 12],
        ['cabinet', 5, 14],
      ]);
      expect(unfedAdvice(c.ctx)).toContain(
        'A Wellness Consultant for the Consultation Room standing without one would let them draw',
      );
      hire(c.sim, 'consultant');
      expect(unfedStations(capacity(c.ctx))).toBe(0);
      expect(unfedAdvice(c.ctx)).toBe('');
    });

    it('and nothing while every staffed station draws', () => {
      const c = twoRooms();
      expect(unfedStations(capacity(c.ctx))).toBe(0);
      expect(unfedAdvice(c.ctx)).toBe('');
    });

    it('in a toast, once, the first day it happens', () => {
      const c = sixStations();
      c.sim.drain();
      run(c.sim, DAY_SECONDS * 1.1);
      expect(toasts(c.sim.drain()).filter((t) => t.includes('draw no guests'))).toEqual([unfedAdvice(c.ctx)]);
      run(c.sim, DAY_SECONDS * 2);
      expect(toasts(c.sim.drain()).filter((t) => t.includes('draw no guests'))).toEqual([]);
    });
  });

  it('draws six stations 1.6 times as often as one, and stops growing at 2.5 times', () => {
    expect(capacityArrivals({ fed: 0 })).toBe(1);
    expect(capacityArrivals({ fed: 1 })).toBe(1);
    expect(capacityArrivals({ fed: 6 })).toBeCloseTo(1.6, 5);
    expect(capacityArrivals({ fed: 14 })).toBeCloseTo(2.5, 5);
    expect(capacityArrivals({ fed: 30 })).toBe(CAPACITY_ARRIVALS.most);
  });

  it('sets the pace guests arrive at, with reputation the base and the difficulty on top', () => {
    const c = twoRooms();
    c.s.reputation = 50;
    c.s.open = true;
    const pace = c.sim.arrivalPace();
    // 20 seconds a guest at 50% reputation: 9 a month
    expect(pace.base).toBeCloseTo(9, 5);
    expect(pace.staffed).toBeCloseTo(1.24, 5);
    const parts = pace.parts.center * pace.parts.time * pace.parts.grade * pace.parts.rival * pace.parts.mishap;
    expect(pace.seconds).toBeCloseTo(20 / parts / 1.24 / pace.lines / pace.difficulty, 5);
    expect(pace.perMonth).toBeCloseTo(180 / pace.seconds, 5);
    // the next guest comes within three tenths either side of it
    c.s.spawnT = 0;
    admitGuests(c.ctx, 0.01);
    expect(c.s.spawnT).toBeGreaterThanOrEqual(pace.seconds * 0.7 - 1e-9);
    expect(c.s.spawnT).toBeLessThanOrEqual(pace.seconds * 1.3 + 1e-9);
    // a harder setting slows the same center down
    c.s.difficulty = { arrivals: 'harder' };
    expect(c.sim.arrivalPace().seconds).toBeGreaterThan(pace.seconds);
  });
});

describe('the guests let in at once', () => {
  it('are a few, and more for each staffed treatment station and staffed Consultation Room', () => {
    const c = twoRooms();
    const { base, station, consult } = GUEST_CAP;
    expect(GUEST_CAP).toEqual(CAP_NOW);
    expect(guestCap(c.ctx)).toBe(base + station * 3 + consult * 1);
    // a table nobody works lets nobody more in
    addMassageTable(c);
    expect(guestCap(c.ctx)).toBe(base + station * 3 + consult * 1);
    // and with no Consultant, no station is kept in guests
    c.consultant.state = 'leaving';
    expect(guestCap(c.ctx)).toBe(base);
  });

  it('turn the rest away once the building is full, and count them', () => {
    const c = twoRooms();
    c.s.open = true;
    const cap = guestCap(c.ctx);
    while (guestsCounted(c.s) < cap) spawnGuest(c.ctx);
    const away = c.s.tally.turnedAway ?? 0;
    c.s.spawnT = 0;
    admitGuests(c.ctx, 0.01);
    expect(guestsCounted(c.s)).toBe(cap);
    expect(c.s.tally.turnedAway).toBe(away + 1);
  });
});

describe('the pace, in words', () => {
  /** A center's pace: 28 a month at the Boardwalk in summer, with six staffed stations, unless told otherwise. */
  const pace = (over: Partial<ArrivalPace> = {}): ArrivalPace => ({
    base: 9,
    parts: { center: 1, time: 1.9, grade: 1.1, rival: 1, mishap: 1 },
    capacity: { stations: 6, by: { massage: 4, acupuncture: 2 }, away: 0, idle: 0, consults: 2, fed: 6, machines: [] },
    staffed: 1.6,
    lines: 0.92,
    difficulty: 1,
    tables: 28,
    machines: [],
    wave: 0,
    seconds: 180 / 28,
    perMonth: 28,
    ...over,
  });
  const boardwalk = centerOf(newGame('boardwalk'));
  const { base, station, consult } = GUEST_CAP;

  it('gives each factor with the count behind it', () => {
    expect(paceNote(pace(), 50, boardwalk)).toBe(
      'About 28 new guests a month: 9 at 50% reputation, ×1.6 for 6 staffed treatment stations, ×1.9 for the season, ×1.1 for its grade, less 8% kept away by long lines.',
    );
    const plain = { center: 1, time: 1, grade: 1, rival: 1, mishap: 1 };
    // one station, and what another would bring
    expect(
      paceNote(
        pace({
          capacity: { stations: 1, by: { massage: 1 }, away: 0, idle: 0, consults: 1, fed: 1, machines: [] },
          staffed: 1,
          parts: plain,
          lines: 1,
          perMonth: 9,
        }),
        50,
        boardwalk,
      ),
    ).toBe(
      'About 9 new guests a month: 9 at 50% reputation, 1 staffed treatment station (each one more brings 12% more).',
    );
    // more stations than the consultations keep in guests
    expect(
      paceNote(
        pace({
          capacity: { stations: 7, by: {}, away: 0, idle: 0, consults: 1, fed: 4, machines: [] },
          staffed: 1.36,
          parts: plain,
          lines: 1,
          perMonth: 12,
        }),
        40,
        boardwalk,
      ),
    ).toBe(
      'About 12 new guests a month: 9 at 40% reputation, ×1.36 for 4 of 7 staffed treatment stations (1 Consultation Room keeps only 4 in guests).',
    );
  });

  it('names the stations that draw nobody, and why', () => {
    expect(capacityNote(pace().capacity)).toBeNull();
    expect(capacityNote({ stations: 7, by: {}, away: 1, idle: 2, consults: 1, fed: 4, machines: [] })).toBe(
      '3 staffed treatment stations draw nobody more: every guest is seen in a Consultation Room first, and each keeps only 4 stations in guests. Another would let them draw, and let more in at once. 2 treatment stations have nobody on the payroll to work them: a practitioner for each would bring guests more often and let more in at once. 1 treatment station stands idle while its practitioner is away on a course or a house call, and draws nobody until they are back.',
    );
  });

  it('gives the limit, what it is made of, and who found it full, with the lever', () => {
    const cap = pace().capacity;
    const made = `${base}, and ${station} for each of 6 staffed treatment stations and ${consult} for each of 2 staffed Consultation Rooms`;
    expect(limitNote({ building: 20, own: null, inside: 18, away: 0 }, cap)).toBe(
      `The building lets in 20 guests at once: ${made}. 18 in now. Nobody has found it full this month.`,
    );
    expect(limitNote({ building: 20, own: 12, inside: 12, away: 5 }, cap)).toBe(
      `The building lets in 20 guests at once: ${made}. 12 in now. Your own limit is 12. 5 guests found it full this month and went elsewhere, with their fees: another staffed treatment station lets in ${station} more, or raise your own limit.`,
    );
    // where the consultation holds the stations back, a Consultation Room is the lever
    expect(
      limitNote({ building: 14, own: null, inside: 14, away: 3 }, { ...cap, stations: 7, consults: 1, fed: 4 }),
    ).toContain(`another staffed Consultation Room lets in ${consult + station * 3} more.`);
  });

  it("is in the date's hover as well", () => {
    expect(calendarTip(10, boardwalk, 0, { p: pace(), reputation: 50 })).toBe(
      `Day 11 of month 1, year 1: Winter: ×${boardwalk.seasons!.winter} the usual guests. Spring (×1) from day 1 of month 3, in 50 days. ${paceNote(pace(), 50, boardwalk)}`,
    );
  });
});

describe('a long line', () => {
  it('puts nobody off up to three waiting for each place, then a tenth more for each, up to half', () => {
    expect(lineFactor(0, 2)).toBe(1);
    expect(lineFactor(6, 2)).toBe(1);
    expect(lineFactor(8, 2)).toBeCloseTo(1 - LINE_PUT_OFF.each);
    expect(lineFactor(100, 1)).toBe(1 - LINE_PUT_OFF.most);
    // with nobody to see them, guests wait as if for one
    expect(lineFactor(5, 0)).toBeCloseTo(0.8);
  });

  it('counts the guests waiting for a discipline and lowers its pull', () => {
    const c = openCenter(1);
    runUntil(c.sim, () => c.s.guests.length >= 1, 300);
    const before = c.sim.demand().find((r) => r.discipline === 'massage')!;
    expect(before.line).toMatchObject({ places: 1, factor: 1 });
    // six guests waiting for the one therapist, as diagnosed guests do
    const g = c.s.guests[0]!;
    const massage = CONDITIONS.find((x) => MODALITIES[x.modality].discipline === 'massage')!;
    for (let i = 0; i < 6; i++)
      c.s.guests.push({ ...g, id: 9000 + i, goal: 'treat', state: 'waiting', condition: massage.id });
    const row = c.sim.demand().find((r) => r.discipline === 'massage')!;
    expect(row.line.waiting).toBeGreaterThanOrEqual(6);
    expect(row.line.factor).toBeLessThan(1);
    expect(row.pull).toBeCloseTo((before.pull * row.line.factor) / before.line.factor);
  });

  it('keeps those it puts off away altogether, so guests arrive less often', () => {
    /** A discipline drawing so many guests before its line puts some off. */
    const row = (pull: number, factor: number) =>
      ({ pull: pull * factor, line: { waiting: 0, places: 1, factor } }) as DisciplineDemand;
    expect(lineArrivals([])).toBe(1);
    expect(lineArrivals([row(1, 1), row(1, 1)])).toBe(1);
    // half of one of two equal disciplines put off: a quarter fewer guests in all
    expect(lineArrivals([row(1, 1), row(1, 0.5)])).toBeCloseTo(0.75);
  });
});

describe('the Guests panel', () => {
  const base: DisciplineDemand = {
    discipline: 'sound',
    popularity: 0.6,
    following: 50,
    followed: 1.5,
    room: { pull: 2 },
    conditions: 3,
    offered: 3,
    training: 1,
    untrained: [],
    away: [],
    unequipped: [],
    gaps: [],
    line: { waiting: 0, places: 1, factor: 1 },
    flavour: 1,
    pull: 1.8,
    share: 0.3,
  };

  it('puts multipliers and words to the factors', () => {
    expect(times(1)).toBe('×1');
    expect(times(1.25)).toBe('×1.25');
    expect(times(0.6)).toBe('×0.6');
    expect(popularityWord(1)).toBe('Everyday');
    expect(popularityWord(0.6)).toBe('Niche');
    expect(followingWord(5)).toBe('Barely known');
    expect(followingWord(75)).toBe('Talked about everywhere');
  });

  it('says how long a line is, and that it puts guests off, after what training or an item would bring', () => {
    const long = { ...base, discipline: 'massage' as const, line: { waiting: 8, places: 2, factor: 0.9 } };
    expect(lineWord(long)).toBe('8 waiting for 2 Massage Therapists');
    expect(lineWord({ ...base, line: { waiting: 3, places: 4, factor: 1 } })).toBe('3 waiting for 4 mats');
    expect(lineWord({ ...base, line: { waiting: 2, places: 0, factor: 1 } })).toBe('2 waiting');
    expect(demandAdvice(long)).toMatch(
      /^The line for massage therapy is putting new guests off: 8 waiting for 2 Massage Therapists\./,
    );
    expect(demandAdvice({ ...long, untrained: ['deep'], unequipped: ['sports'] })).toMatch(
      /^Guests needing Deep Tissue massage stay away while nobody is trained in it\./,
    );
  });

  it('advises training first, then word of mouth, then the room, and nothing when all is well', () => {
    // those staying away for want of training come first, then those a new item would bring
    expect(demandAdvice({ ...base, untrained: ['forks'], unequipped: ['crystalbowls'], offered: 2 })).toMatch(
      /^Guests needing Tuning Forks stay away while nobody is trained in it\./,
    );
    expect(demandAdvice({ ...base, unequipped: ['crystalbowls', 'gong'] })).toBe(
      'A Crystal Bowls and a Gong in a Sound Bath Studio would bring guests needing Crystal Bowls and Gong Bath, which your staff are trained in.',
    );
    // nobody to give it comes before a long line, which a practitioner leaving can leave behind
    const left = { waiting: 6, places: 0, factor: 0.8 };
    expect(demandAdvice({ ...base, untrained: ['sound', 'forks'], offered: 0, training: 0, line: left })).toBe(
      'Guests come for sound healing only once someone here can give it. A Sound Healer would bring them.',
    );
    expect(demandAdvice({ ...base, following: 10 })).toMatch(/^Few have heard of sound healing here yet/);
    expect(demandAdvice({ ...base, room: { pull: 1.1 } })).toMatch(
      /^A finer, quieter Sound Bath Studio would draw more/,
    );
    expect(demandAdvice(base)).toBeNull();
  });
});

describe('an ailment with a season', () => {
  it('comes as often over the year as one without', () => {
    for (const c of CONDITIONS.filter((x) => x.seasons)) {
      const of = (['winter', 'spring', 'summer', 'autumn'] as const).map((s) => c.seasons?.[s] ?? 1);
      expect(of.reduce((a, b) => a + b) / 4, c.id).toBeCloseTo(1);
    }
  });

  it('comes in its season and not out of it: nobody is sunburned at the Boardwalk in winter', () => {
    const ctx = createContext(newGame('boardwalk'));
    const lobstered = conditionOf('lobstered');
    ctx.s.startMonth = 0;
    /** How much more often than usual it comes on a day of the year. */
    const on = (day: number) => {
      ctx.s.day = day;
      return seasonal(ctx.s, lobstered);
    };
    expect(on(10)).toBe(0);
    expect(on(200)).toBeGreaterThan(on(100));
    expect(on(100)).toBeGreaterThan(0);
    // anything without a season comes all year round
    expect(seasonal(ctx.s, conditionOf('sealegs'))).toBe(1);
    /** What guests come with on a day, with nothing on offer but the plainest massage. */
    const plain = (day: number) => {
      ctx.s.day = day;
      return Array.from({ length: 40 }, (_, i) => chooseCondition(ctx, 0.5, i / 40));
    };
    expect(plain(10)).not.toContain('lobstered');
    expect(plain(200)).toContain('lobstered');
  });
});
