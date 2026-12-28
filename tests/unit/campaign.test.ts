// The campaign: which centers are open, the progress kept between games, and what sets each center apart.
import { beforeEach, describe, expect, it } from 'vitest';

import { newGameCenter } from '../../src/app/start';
import { centerOpen, freshCampaign, nextCenter, withStars } from '../../src/core/campaign';
import { CAMPAIGN, type CenterId, CENTERS } from '../../src/core/data';
import { seasonOf } from '../../src/core/format';
import { setSeed } from '../../src/core/random';
import { admitGuests, guestCap, guestsCounted, INTAKE_CAP_MIN, rollCondition } from '../../src/core/sim/arrivals';
import { createContext } from '../../src/core/sim/context';
import { drainEvents } from '../../src/core/sim/events';
import { LESSON_IDS, LESSONS_BEFORE_MEMORY } from '../../src/core/sim/lessons';
import { monthSoFar } from '../../src/core/sim/records';
import { Sim } from '../../src/core/sim/sim';
import {
  arrivalFactor,
  impatience,
  inRush,
  SEASON_AHEAD_DAYS,
  seasonAhead,
  seasonNews,
  seasonOutlook,
  updateTwists,
} from '../../src/core/sim/twists';
import { addWear } from '../../src/core/sim/upkeep';
import { disciplineHere, disciplineOn, newGame, offeringHere, offeringOn } from '../../src/core/state/game';
import { loadCampaign, recordGame, recordLesson } from '../../src/storage/campaign';
import { AUTOSAVE_ID, MAX_SAVES, PREVIOUS_ID, type SaveInfo } from '../../src/storage/saves';
import {
  campaignCards,
  cannotKeepText,
  nextCenterChoice,
  restartWarning,
  threeStarName,
  threeStarSlot,
} from '../../src/ui/lib/campaign';
import { hireableRoles } from '../../src/ui/lib/catalog';
import { newRoomsText } from '../../src/ui/lib/unlocks';
import { offerAll, openCenter, runUntil } from './helpers';

describe('the campaign trail', () => {
  it('opens each center once the one before it has a star', () => {
    expect(CAMPAIGN).toEqual(['willow', 'exchange', 'boardwalk', 'highpines', 'orchard']);
    expect(centerOpen({}, 'willow')).toBe(true);
    expect(centerOpen({}, 'exchange')).toBe(false);
    expect(centerOpen({ willow: 1 }, 'exchange')).toBe(true);
    expect(centerOpen({ willow: 3 }, 'sandbox')).toBe(false);
    expect(nextCenter('willow')).toBe('exchange');
    expect(nextCenter('exchange')).toBe('boardwalk');
    expect(nextCenter('boardwalk')).toBe('highpines');
    expect(nextCenter('highpines')).toBe('orchard');
    expect(nextCenter('orchard')).toBeUndefined();
    expect(nextCenter('sandbox')).toBeUndefined();
  });

  it('keeps the best stars earned, and never counts the sandbox', () => {
    const one = withStars({}, 'willow', 1);
    expect(one).toEqual({ willow: 1 });
    expect(withStars(one, 'willow', 0)).toBe(one);
    expect(withStars(one, 'willow', 2)).toEqual({ willow: 2 });
    expect(withStars(one, 'sandbox', 3)).toBe(one);
  });

  it('shows a card per center, saying how far along it is or what opens it', () => {
    const [willow, exchange] = campaignCards({});
    expect(willow).toMatchObject({ name: 'Willow Lane', open: true, earned: 0, of: 3, extras: [] });
    expect(exchange).toMatchObject({
      open: false,
      locked: 'Earn a star at Willow Lane to open',
      extras: ['Acupuncture', 'Qi Gong classes'],
    });
    expect(campaignCards({ willow: 2 })[1]?.open).toBe(true);
  });

  it('keeps the Qi Gong classes out of Willow Lane, and brings them in from The Exchange', () => {
    const willow = newGame('willow');
    const exchange = newGame('exchange');
    expect(offeringHere(willow, 'qigong')).toBe(false);
    expect(offeringOn(willow, 'qigong')).toBe(false);
    expect(offeringHere(exchange, 'qigong')).toBe(true);
    expect(offeringOn(exchange, 'qigong')).toBe(true);
    // so at Willow Lane's second star, neither the studio nor its Instructor comes up
    expect(hireableRoles(2, (o) => offeringOn(willow, o))).not.toContain('instructor');
    expect(newRoomsText(2, (o) => offeringOn(willow, o), 'willow')).not.toContain('Qi Gong');
    expect(hireableRoles(2, (o) => offeringOn(exchange, o))).toContain('instructor');
    expect(newRoomsText(2, (o) => offeringOn(exchange, o), 'exchange')).toContain('Qi Gong Studio');
    // the switch still turns them off where they are on offer
    exchange.options.qigong = false;
    expect(offeringHere(exchange, 'qigong')).toBe(true);
    expect(offeringOn(exchange, 'qigong')).toBe(false);
    expect(hireableRoles(2, (o) => offeringOn(exchange, o))).not.toContain('instructor');
  });

  it('reads the choice that starts a game', () => {
    expect(newGameCenter('new')).toBe('sandbox');
    expect(newGameCenter('new:exchange')).toBe('exchange');
    expect(newGameCenter('new:atlantis')).toBeNull();
    expect(newGameCenter('auto')).toBeNull();
  });
});

/** A saved game's entry in the list, in a center, saved `ago` minutes before the others. */
const saved = (id: string, center: CenterId, name = 'Autosave', ago = 0): SaveInfo => ({
  id,
  name,
  savedAt: 1_000_000 - ago * 60_000,
  day: 40,
  money: 5000,
  stars: 1,
  healed: 30,
  center,
  startMonth: 2,
});

describe('continuing and restarting a center', () => {
  it('picks up the latest save in each center, and none in a center never saved', () => {
    // newest first, as the list of saves comes
    const saves = [
      saved(AUTOSAVE_ID, 'exchange'),
      saved('a1', 'willow', 'Spring'),
      saved(PREVIOUS_ID, 'willow', '', 5),
    ];
    const [willow, exchange, boardwalk] = campaignCards({ willow: 1 }, saves);
    expect(willow?.save?.id).toBe('a1');
    expect(exchange?.save?.id).toBe(AUTOSAVE_ID);
    expect(boardwalk?.save).toBeUndefined();
    // a sandbox game is no center's
    expect(campaignCards({}, [saved('s', 'sandbox')]).every((c) => !c.save)).toBe(true);
  });

  it('says what becomes of the game there, and keeps the campaign', () => {
    /** Willow Lane's card, with two stars and these saves. */
    const cards = (saves: SaveInfo[]) => campaignCards({ willow: 2 }, saves)[0]!;
    const auto = [saved(AUTOSAVE_ID, 'willow')];
    const warning = restartWarning(cards(auto), auto);
    expect(warning.title).toBe('Restart Willow Lane?');
    expect(warning.game).toContain('moves to "Previous game"');
    expect(warning.game).toContain('Your game there, on Day 11, Month 4, Year 1, moves');
    expect(warning.kept).toBe(
      'You keep its 2 stars, your karma, achievements and everything unlocked: the campaign never takes back what it has earned.',
    );
    // the game there is the previous game, and the autosave, another center's, would take its place
    const previous = [saved(AUTOSAVE_ID, 'exchange'), saved(PREVIOUS_ID, 'willow', 'Previous game', 5)];
    // ...and it is the last game there, so it is kept as a save of its own
    expect(restartWarning(cards(previous), previous).game).toContain('is kept under Load game as a save of its own');
    // ...or the center has another, such as the one kept as it moved on, so it is not overstated as lost
    const moved = [...previous, saved('t3', 'willow', 'Willow Lane, three stars', 6)];
    expect(restartWarning(cards(moved), moved).game).toContain('your other saves there stay under Load game');
    const alone = [saved(PREVIOUS_ID, 'willow', 'Previous game')];
    expect(restartWarning(cards(alone), alone).game).toContain('stays under Load game');
    const named = [saved('a1', 'willow', 'Spring')];
    expect(restartWarning(cards(named), named).game).toContain('Your save "Spring" stays under Load game');
    // with no star yet, there are none to keep
    const fresh = campaignCards({}, auto)[0]!;
    expect(restartWarning(fresh, auto).kept).toMatch(/^You keep your karma/);
    expect(restartWarning({ ...fresh, earned: 1 }, auto).kept).toMatch(/^You keep its star, /);
  });

  it('leads the third star on to the next center, started or not', () => {
    // not started: a new game there, even before the autosave records the star that opened it
    expect(nextCenterChoice('willow', 3, false, {}, [])).toEqual({
      id: 'exchange',
      name: 'The Exchange',
      what: 'new:exchange',
      started: false,
    });
    // started: its latest save
    const saves = [saved(AUTOSAVE_ID, 'willow'), saved('b2', 'exchange', 'Busy', 1), saved('b1', 'exchange', 'Old', 9)];
    expect(nextCenterChoice('willow', 3, false, { willow: 3 }, saves)).toMatchObject({ what: 'b2', started: true });
  });

  it("keeps a game moving on in its center's one three-star save, and says why when it cannot", () => {
    expect(threeStarName('willow')).toBe('Willow Lane, three stars');
    const saves = [saved(AUTOSAVE_ID, 'willow'), saved('t1', 'exchange', 'The Exchange, three stars')];
    expect(threeStarSlot('willow', saves)).toBeUndefined();
    expect(threeStarSlot('willow', [...saves, saved('t2', 'willow', 'Willow Lane, three stars')])).toBe('t2');
    // a save of that name from another center is not this one's
    expect(threeStarSlot('exchange', [saved('t3', 'willow', 'The Exchange, three stars')])).toBeUndefined();
    const full = Array.from({ length: MAX_SAVES }, (_, i) => saved(`s${i}`, 'sandbox', `Save ${i}`));
    expect(cannotKeepText([saved(PREVIOUS_ID, 'willow'), ...full])).toBe(
      `All ${MAX_SAVES} named saves are in use, so this game could not be kept as one.`,
    );
    expect(cannotKeepText(saves)).toContain('no room left in storage');
  });

  it('leads nowhere before the last star, after the last center, in the sandbox, or to a center a cheat would open', () => {
    expect(nextCenterChoice('willow', 2, false, { willow: 2 }, [])).toBeUndefined();
    expect(nextCenterChoice('orchard', 3, false, { orchard: 3 }, [])).toBeUndefined();
    expect(nextCenterChoice('sandbox', 3, false, {}, [])).toBeUndefined();
    // the campaign keeps nothing from a cheated game, so the next center is offered only if another game opened it
    expect(nextCenterChoice('willow', 3, true, {}, [])).toBeUndefined();
    expect(nextCenterChoice('willow', 3, true, { willow: 1 }, [])?.what).toBe('new:exchange');
  });
});

describe('campaign progress', () => {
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

  /** Note the stars a game in a center has reached. */
  const recordStars = (center: CenterId, stars: number) => recordGame({ ...newGame(center), stars });

  it('is kept between games, best stars only', () => {
    expect(loadCampaign().stars).toEqual({});
    recordStars('willow', 1);
    recordStars('willow', 0);
    recordStars('sandbox', 3);
    expect(loadCampaign().stars).toEqual({ willow: 1 });
    recordStars('willow', 2);
    expect(loadCampaign().stars).toEqual({ willow: 2 });
  });

  it('ignores junk', () => {
    store.set('pressure-point-campaign', 'not json');
    expect(loadCampaign()).toEqual({
      stars: {},
      gifts: {},
      achieved: [],
      unlocked: [],
      decor: [],
      bonus: 0,
      lessons: [],
    });
    expect(loadCampaign()).toEqual(freshCampaign());
    store.set(
      'pressure-point-campaign',
      JSON.stringify({ stars: { willow: 2, atlantis: 3, exchange: 'lots', sandbox: -1 } }),
    );
    expect(loadCampaign().stars).toEqual({ willow: 2 });
  });

  it('remembers each lesson shown, once, in whatever game it was shown', () => {
    expect(loadCampaign().lessons).toEqual([]);
    recordLesson('guest');
    recordLesson('weather');
    recordLesson('guest');
    expect(loadCampaign().lessons).toEqual(['guest', 'weather']);
    // kept beside the stars, which go on being recorded as before
    recordStars('willow', 1);
    expect(loadCampaign()).toMatchObject({ stars: { willow: 1 }, lessons: ['guest', 'weather'] });
  });

  it('ignores lessons it does not know', () => {
    store.set('pressure-point-campaign', JSON.stringify({ lessons: ['heal', 'juggling', 7, 'weather'] }));
    expect(loadCampaign().lessons).toEqual(['heal', 'weather']);
    store.set('pressure-point-campaign', JSON.stringify({ stars: { willow: 1 }, lessons: 'all of them' }));
    expect(loadCampaign().lessons).toEqual([]);
  });

  it('takes a campaign from before it remembered the lessons, with a star, to have been through the ones there were', () => {
    expect(LESSONS_BEFORE_MEMORY).toEqual(LESSON_IDS.filter((id) => id !== 'weather' && id !== 'fire'));
    store.set('pressure-point-campaign', JSON.stringify({ stars: { willow: 2 } }));
    expect(loadCampaign().lessons).toEqual(LESSONS_BEFORE_MEMORY);
    // only the lessons added since are still to come
    expect(LESSON_IDS.filter((id) => !loadCampaign().lessons.includes(id))).toEqual(['weather', 'fire']);
    recordLesson('weather');
    expect(loadCampaign().lessons).toEqual([...LESSONS_BEFORE_MEMORY, 'weather']);
    // with no star, nothing was seen; and a list kept since is taken as it is
    store.set('pressure-point-campaign', JSON.stringify({ stars: {} }));
    expect(loadCampaign().lessons).toEqual([]);
    store.set('pressure-point-campaign', JSON.stringify({ stars: { willow: 2 }, lessons: ['guest'] }));
    expect(loadCampaign().lessons).toEqual(['guest']);
  });
});

describe('what each center offers', () => {
  it('opens disciplines along the way', () => {
    /** A new game in a center. */
    const at = (id: CenterId) => newGame(id);
    expect(disciplineHere(at('willow'), 'acupuncture')).toBe(false);
    expect(disciplineOn(at('willow'), 'massage')).toBe(true);
    expect(disciplineOn(at('exchange'), 'acupuncture')).toBe(true);
    expect(disciplineOn(at('exchange'), 'reiki')).toBe(false);
    expect(disciplineOn(at('sandbox'), 'reiki')).toBe(true);
    // switching one off still works where it exists
    const s = at('exchange');
    s.options = { acupuncture: false };
    expect(disciplineOn(s, 'acupuncture')).toBe(false);
  });

  it('never offers a discipline a center does not have, whatever the stars', () => {
    const sim = new Sim(newGame('willow'));
    sim.s.stars = 3;
    expect(sim.offered('acupuncture')).toBe(false);
    expect(sim.unlocked('cupping')).toBe(false);
  });

  it('brings in more of its local conditions', () => {
    const office = new Set(Object.keys(CENTERS.exchange.conditions ?? {}));
    /** The share of guests arriving with an office ailment, two stars in. */
    const share = (id: CenterId) => {
      setSeed(9);
      const ctx = createContext(newGame(id));
      ctx.s.stars = 2;
      // guests only come for treatments the center has a room for
      ctx.s.rooms.push({
        id: 999,
        type: 'massage',
        x: 10,
        y: 10,
        w: 3,
        h: 3,
        door: { x: 11, y: 12, dx: 0, dy: 1 },
        windows: [],
        done: true,
        priority: false,
        vibes: 0,
        claimedBy: 0,
      });
      offerAll(ctx);
      let hits = 0;
      for (let i = 0; i < 2000; i++) if (office.has(rollCondition(ctx))) hits++;
      return hits / 2000;
    };
    expect(share('sandbox')).toBeCloseTo(0.5, 1);
    expect(share('exchange')).toBeGreaterThan(0.65);
  });
});

describe('rush hours', () => {
  it('come in waves: two days in every six', () => {
    expect(inRush(1)).toBe(false);
    expect(inRush(3)).toBe(true);
    expect(inRush(4.9)).toBe(true);
    expect(inRush(5)).toBe(false);
    expect(inRush(9.5)).toBe(true);
    expect(inRush(11.5)).toBe(false);
  });

  it('bunch up arrivals and shorten tempers at The Exchange, and nowhere else', () => {
    const exchange = createContext(newGame('exchange'));
    const { rush } = CENTERS.exchange;
    exchange.s.day = 3.5;
    expect(arrivalFactor(exchange)).toBe(rush?.peak);
    expect(impatience(exchange)).toBe(rush?.impatience);
    exchange.s.day = 0.5;
    expect(arrivalFactor(exchange)).toBe(rush?.lull);
    // tempers are short only while the rush lasts
    expect(impatience(exchange)).toBe(1);
    const sandbox = createContext(newGame());
    sandbox.s.day = 0.1;
    expect(arrivalFactor(sandbox)).toBe(1);
    expect(impatience(sandbox)).toBe(1);
  });

  it('are explained the first time one starts, and not again', () => {
    const ctx = createContext(newGame('exchange'));
    ctx.s.open = true;
    ctx.s.day = 3.001;
    updateTwists(ctx, 0.1);
    expect(drainEvents(ctx)).toEqual([
      expect.objectContaining({ type: 'toast', text: expect.stringContaining('Rush hour') }),
    ]);
    ctx.s.day = 9.001;
    updateTwists(ctx, 0.1);
    expect(drainEvents(ctx)).toEqual([]);
  });
});

describe('The Exchange', () => {
  it('can be built and run inside its own walls', () => {
    setSeed(6);
    const sim = new Sim(newGame('exchange'));
    sim.s.money = 100_000;
    /** Build a finished room with its furniture. */
    const room = (type: 'consult' | 'massage', rect: object, door: object, items: [string, number, number][]) => {
      const r = sim.createRoom(type, rect as never, door as never);
      for (const [t, x, y] of items)
        expect(sim.placeItem(t as never, x, y, 0, { free: true, roomId: r.id }), t).not.toBeNull();
      sim.finishRoom(r);
    };
    expect(sim.placeItem('reception_desk', 14, 13, 0)).not.toBeNull();
    room('consult', { x: 5, y: 6, w: 4, h: 4 }, { x: 8, y: 8, dx: 1, dy: 0 }, [
      ['consult_desk', 6, 7],
      ['cabinet', 5, 9],
    ]);
    room('massage', { x: 20, y: 6, w: 4, h: 4 }, { x: 21, y: 9, dx: 0, dy: 1 }, [
      ['massage_table', 21, 6],
      ['oil_trolley', 23, 6],
    ]);
    for (const role of ['receptionist', 'consultant', 'therapist'] as const) {
      const best = sim.s.candidates.filter((c) => c.role === role).sort((a, b) => b.skill - a.skill)[0];
      expect(best && sim.hire(best.id), role).toBeTruthy();
    }
    runUntil(sim, () => sim.s.stats.healed >= 3, 1200);
    expect(sim.objectives()[0]?.label).toMatch(/^Heal 15 guests/);
  });
});

describe('The Boardwalk', () => {
  it('has seasons, starting the year in winter', () => {
    expect(seasonOf(0)).toBe('winter');
    expect(seasonOf(2 * 30)).toBe('spring');
    expect(seasonOf(5 * 30 + 10)).toBe('summer');
    expect(seasonOf(8 * 30)).toBe('autumn');
    expect(seasonOf(11 * 30)).toBe('winter');
    expect(seasonOf(12 * 30 + 5 * 30)).toBe('summer');
  });

  it('is busy in summer and quiet in winter, and nothing else has seasons', () => {
    const ctx = createContext(newGame('boardwalk'));
    const seasons = CENTERS.boardwalk.seasons;
    ctx.s.day = 6 * 30;
    expect(arrivalFactor(ctx)).toBe(seasons?.summer);
    ctx.s.day = 10;
    expect(arrivalFactor(ctx)).toBe(seasons?.winter);
    ctx.s.day = 3 * 30;
    expect(arrivalFactor(ctx)).toBe(1);
    expect(new Sim(newGame('boardwalk')).season()).toBe('winter');
  });

  it('announces each season as it starts, with the guests to expect against last month', () => {
    const ctx = createContext(newGame('boardwalk'));
    const seasons = CENTERS.boardwalk.seasons!;
    ctx.s.open = true;
    ctx.s.months = [{ ...monthSoFar(ctx), arrived: 20 }];
    ctx.s.day = 5 * 30 + 0.01;
    updateTwists(ctx, 0.1);
    expect(drainEvents(ctx)).toEqual([
      {
        type: 'announce',
        text: expect.stringContaining(
          `Until autumn, about ×${seasons.summer} the usual guests. Last month 20 came; expect about ${Math.round(20 * seasons.summer)} a month.`,
        ),
      },
    ]);
    ctx.s.day += 1;
    updateTwists(ctx, 0.1);
    expect(drainEvents(ctx)).toEqual([]);
    // autumn after a summer month: the pace comes down against the summer's
    ctx.s.day = 8 * 30 + 0.01;
    ctx.s.months = [{ ...monthSoFar(ctx), arrived: 38 }];
    expect(seasonOutlook(ctx.s, 'autumn')).toEqual({
      season: 'autumn',
      factor: 1,
      last: 38,
      expect: Math.round(38 / seasons.summer),
    });
    // and in the first month there is nothing to go by
    ctx.s.months = [];
    expect(seasonOutlook(ctx.s, 'winter')).toEqual({
      season: 'winter',
      factor: seasons.winter,
      last: null,
      expect: null,
    });
    expect(seasonNews(ctx.s, 'winter')).not.toContain('expect about');
  });

  it('says a fortnight ahead what a summer or a winter will bring, in numbers, and names the levers', () => {
    const ctx = createContext(newGame('boardwalk'));
    const seasons = CENTERS.boardwalk.seasons!;
    ctx.s.open = true;
    ctx.s.months = [{ ...monthSoFar(ctx), arrived: 20 }];
    ctx.s.day = 5 * 30 - SEASON_AHEAD_DAYS + 0.01;
    updateTwists(ctx, 0.1);
    const summer = drainEvents(ctx);
    expect(summer).toHaveLength(1);
    expect(summer[0]).toMatchObject({ type: 'toast' });
    const text = JSON.stringify(summer[0]);
    expect(text).toContain(`Summer in ${SEASON_AHEAD_DAYS} days`);
    expect(text).toContain(`Last month 20 came; expect about ${Math.round(20 * seasons.summer)} a month.`);
    expect(text).toContain('a limit on guests at once');
    expect(seasonAhead(ctx.s, 'winter')).toContain('The wages stay as they are');
    // and not for spring or autumn
    ctx.s.day = 2 * 30 - SEASON_AHEAD_DAYS + 0.01;
    updateTwists(ctx, 0.1);
    expect(drainEvents(ctx)).toEqual([]);
  });

  it('lets the player limit guests at once below what the building takes, and lift the limit', () => {
    const { sim, s } = openCenter(1);
    const ctx = createContext(s);
    expect(s.intakeCap).toBeNull();
    expect(sim.intakeLimit()).toBe(guestCap(ctx));
    sim.setIntakeCap(6);
    expect(sim.intakeLimit()).toBe(6);
    s.open = true;
    for (let i = 0; i < 20; i++) {
      s.spawnT = 0;
      admitGuests(ctx, 0.1);
    }
    expect(guestsCounted(s)).toBe(6);
    // and those who found it full are counted, as the cost of the limit
    expect(s.stats.turnedAway).toBe(14);
    expect(s.tally.turnedAway).toBe(14);
    // no lower than a handful, and no higher than the building: the building's own limit still holds
    sim.setIntakeCap(1);
    expect(s.intakeCap).toBe(INTAKE_CAP_MIN);
    sim.setIntakeCap(1000);
    expect(sim.intakeLimit()).toBe(guestCap(ctx));
    sim.setIntakeCap(null);
    expect(s.intakeCap).toBeNull();
    expect(sim.intakeLimit()).toBe(guestCap(ctx));
  });

  it('has its own seaside ailments, found nowhere else', () => {
    const local = ['lobstered', 'sealegs', 'gull'];
    /** The local ailments that turn up among many guests in a center, two stars in, with every room built. */
    const seen = (id: CenterId) => {
      setSeed(3);
      const ctx = createContext(newGame(id));
      ctx.s.stars = 2;
      // in summer, sunburn being a summer's ailment
      ctx.s.day = 200;
      for (const type of ['massage', 'acupuncture', 'reiki'] as const)
        ctx.s.rooms.push({
          id: ctx.s.nextId++,
          type,
          x: 0,
          y: 0,
          w: 3,
          h: 3,
          door: { x: 1, y: 2, dx: 0, dy: 1 },
          windows: [],
          done: true,
          priority: false,
          vibes: 0,
          claimedBy: 0,
        });
      offerAll(ctx);
      const found = new Set<string>();
      for (let i = 0; i < 3000; i++) found.add(rollCondition(ctx));
      return local.filter((c) => found.has(c));
    };
    expect(seen('boardwalk')).toEqual(local);
    expect(seen('sandbox')).toEqual([]);
    expect(seen('exchange')).toEqual([]);
  });

  it('can be built and run inside its own walls', () => {
    setSeed(8);
    const sim = new Sim(newGame('boardwalk'));
    sim.s.money = 100_000;
    /** Build a finished room with its furniture. */
    const room = (type: 'consult' | 'massage', rect: object, door: object, items: [string, number, number][]) => {
      const r = sim.createRoom(type, rect as never, door as never);
      for (const [t, x, y] of items)
        expect(sim.placeItem(t as never, x, y, 0, { free: true, roomId: r.id }), t).not.toBeNull();
      sim.finishRoom(r);
    };
    expect(sim.placeItem('reception_desk', 14, 13, 0)).not.toBeNull();
    room('consult', { x: 4, y: 7, w: 4, h: 4 }, { x: 7, y: 9, dx: 1, dy: 0 }, [
      ['consult_desk', 5, 8],
      ['cabinet', 4, 10],
    ]);
    room('massage', { x: 21, y: 7, w: 4, h: 4 }, { x: 22, y: 10, dx: 0, dy: 1 }, [
      ['massage_table', 22, 7],
      ['oil_trolley', 24, 7],
    ]);
    for (const role of ['receptionist', 'consultant', 'therapist'] as const) {
      const best = sim.s.candidates.filter((c) => c.role === role).sort((a, b) => b.skill - a.skill)[0];
      expect(best && sim.hire(best.id), role).toBeTruthy();
    }
    runUntil(sim, () => sim.s.stats.healed >= 3, 1500);
    expect(sim.objectives()[0]?.label).toMatch(/^Heal 25 guests/);
  });

  it('offers reiki, and wears equipment out faster', () => {
    expect(disciplineOn(newGame('boardwalk'), 'reiki')).toBe(true);
    /** The wear one use adds to a massage table in a center. */
    const wearIn = (id: CenterId) => {
      const ctx = createContext(newGame(id));
      const table = { type: 'massage_table', wear: 0 } as never as Parameters<typeof addWear>[1];
      addWear(ctx, table);
      return table.wear;
    };
    expect(wearIn('boardwalk')).toBeCloseTo(wearIn('sandbox') * (CENTERS.boardwalk.wear ?? 1));
  });
});
