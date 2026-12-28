// Regulars: a guest who enjoyed their visit may come back every few weeks, under their own name and looking the same,
// to be greeted at Reception. The better each visit goes the more loyal they grow, and the more loyal, the more patient
// they are, the sooner they come back and the more they tip; a bad visit or two and they stop coming. Who takes to the
// place, and when they come back, is settled by who they are rather than by the game's random numbers, so a game
// without regulars plays out as it always did.

import {
  conditionOf,
  DEVOTED_AT,
  DEVOTED_TIP,
  LOYAL_AT,
  LOYAL_TIP,
  LOYALTY_BY_STARS,
  type LoyaltyLevel,
  MODALITIES,
  type Modality,
  REGULAR_GAP_DAYS,
  REGULAR_LOYALTY,
  REGULAR_ODDS,
  REGULAR_PATIENCE,
  REGULAR_PUT_OFF,
  REGULAR_STARS,
  REGULARS_MAX,
  VISION_LOYALTY,
  WON_BACK_LOYALTY,
} from '../data';
import type { GameState, Guest, Regular, Staff } from '../state/types';
import { clamp } from '../util';
import { staffById } from './chars';
import { complains, complaintHolds } from './complaints';
import type { SimContext } from './context';
import { emit, tipOnce, toast } from './events';
import { hasPerk, perkProduct } from './perks';

/** The technique whose guests all come back as regulars. */
export const VISION_QUEST: Modality = 'quest';

/** How a regular stands with the center, by their loyalty. */
export function loyaltyLevel(loyalty: number): LoyaltyLevel {
  if (loyalty >= DEVOTED_AT) return 'devoted';
  if (loyalty >= LOYAL_AT) return 'loyal';
  return 'regular';
}

/**
 * Whether a guest who gave their visit these stars takes to the place: one in a few of those who enjoyed it, settled by
 * their id, and `odds` times as many as that for a class-goer whose Instructor's perk changes it.
 */
export const takesToPlace = (id: number, stars: number, odds = 1) =>
  stars >= REGULAR_STARS &&
  (odds >= 1
    ? id % REGULAR_ODDS < Math.min(REGULAR_ODDS, Math.round(odds))
    : id % Math.round(REGULAR_ODDS / odds) === 0);

/** How a visit changes a regular's loyalty, by the stars they gave it. */
export const loyaltyChange = (stars: number) => LOYALTY_BY_STARS[clamp(Math.round(stars), 1, 5) - 1] ?? 0;

/** Days until a regular comes back: somewhere in the usual gap, by who they are and how often they have been, and
 * sooner the more loyal they are, down to half as long for the most loyal. */
export function returnGap(r: Pick<Regular, 'id' | 'visits' | 'loyalty'>): number {
  const [least, most] = REGULAR_GAP_DAYS;
  const days = least + ((r.id * 7 + r.visits * 13) % (most - least + 1));
  return Math.max(1, Math.round(days * (1 - r.loyalty / 200)));
}

/** The regular a guest is, if they are one. */
export const regularOf = (s: GameState, g: Pick<Guest, 'regular'>) =>
  g.regular ? s.regulars.find((r) => r.id === g.regular) : undefined;

/** Whether a regular is here now, on a visit. */
export const regularHere = (s: GameState, r: Regular) => s.guests.some((g) => g.regular === r.id);

/** The regular due back soonest whose day has come and who is not here already, if any. */
export function dueRegular(s: GameState): Regular | undefined {
  // one with a complaint open, or asked back for one, comes back for that instead
  return s.regulars
    .filter((r) => r.due <= s.day && !regularHere(s, r) && !complaintHolds(s, r.id))
    .sort((a, b) => a.due - b.due)[0];
}

/** How fast a guest's patience drains against usual: slower the more loyal a regular is. */
export function regularPatience(s: GameState, g: Pick<Guest, 'regular'>): number {
  const r = regularOf(s, g);
  return r ? 1 - (REGULAR_PATIENCE * r.loyalty) / 100 : 1;
}

/** What a regular adds to a treatment's fee as a tip: nothing until they are loyal. */
export function tipFor(s: GameState, g: Pick<Guest, 'regular'>, fee: number): number {
  const r = regularOf(s, g);
  if (!r) return 0;
  const level = loyaltyLevel(r.loyalty);
  if (level === 'regular') return 0;
  return Math.round(fee * (level === 'devoted' ? DEVOTED_TIP : LOYAL_TIP));
}

/**
 * How much a guest minds the price of their treatment, against a new guest: a plain regular half as much, and a loyal
 * or devoted one, who knows what the center is worth, not at all. Nor does an emergency guest, who has no choice, nor
 * one asked back after a complaint, who pays nothing.
 */
export function mindsPrice(s: GameState, g: Pick<Guest, 'regular' | 'emergency' | 'comp' | 'halfOff'>): number {
  if (g.emergency || g.comp !== undefined || g.halfOff !== undefined) return 0;
  const r = regularOf(s, g);
  if (!r) return 1;
  return loyaltyLevel(r.loyalty) === 'regular' ? REGULAR_PUT_OFF : 0;
}

/** How Reception greets a regular: by their first name. */
export const greeting = (name: string) => `Welcome back, ${name.split(' ')[0] ?? name}!`;

/** A regular is back: they count another visit, and are pleased to be. */
export function welcomeBack(ctx: SimContext, g: Guest, r: Regular) {
  g.regular = r.id;
  r.visits++;
  emit(ctx, { type: 'float', text: 'Back again', x: g.x, y: g.y, kind: 'good' });
}

/**
 * A regular healed by a Name on the Door remembers who it was, and asks for them by name from then on: they will wait
 * behind a few more guests to be seen by them again. Healed by anyone else, they forget.
 */
function rememberName(ctx: SimContext, r: Regular, g: Guest, healed: boolean) {
  if (!healed || !g.treatedBy) return;
  const st = staffById(ctx, g.treatedBy);
  if (!st || !hasPerk(st, 'name-on-door')) {
    delete r.asksFor;
    return;
  }
  if (r.asksFor !== st.id)
    emit(ctx, { type: 'float', text: `Asks for ${st.name.split(' ')[0] ?? st.name}`, x: g.x, y: g.y, kind: 'good' });
  r.asksFor = st.id;
}

/**
 * A regular consulted by a Consultant who Knows Their History remembers them, and asks for them from then on, until
 * consulted by another who does.
 */
function rememberHistory(ctx: SimContext, r: Regular, g: Guest) {
  if (!g.consultedBy) return;
  const st = staffById(ctx, g.consultedBy);
  if (!st || !hasPerk(st, 'their-history') || r.historyWith === st.id) return;
  r.historyWith = st.id;
  emit(ctx, { type: 'float', text: `Asks for ${st.name.split(' ')[0] ?? st.name}`, x: g.x, y: g.y, kind: 'good' });
}

/** The Consultant a regular asks for, having been consulted by them, if they still Know Their History. */
export function historyFor(ctx: SimContext, g: Pick<Guest, 'regular'>): number | undefined {
  const id = regularOf(ctx.s, g)?.historyWith;
  return id !== undefined && hasPerk(staffById(ctx, id), 'their-history') ? id : undefined;
}

/** Whether this Consultant knows this guest's history: a regular they have consulted before, and still have the perk. */
export const knowsHistory = (ctx: SimContext, g: Pick<Guest, 'regular'>, st: Pick<Staff, 'id'>) =>
  historyFor(ctx, g) === st.id;

/** The member of staff a regular asks for by name, if they still have the perk that earns it. */
export function askedFor(ctx: SimContext, g: Pick<Guest, 'regular'>): number | undefined {
  const id = regularOf(ctx.s, g)?.asksFor;
  return id !== undefined && hasPerk(staffById(ctx, id), 'name-on-door') ? id : undefined;
}

/** How many regulars ask for this member of staff by name: healed by them, or consulted. */
export const askingFor = (s: GameState, st: Pick<Staff, 'id'>) =>
  s.regulars.filter((r) => r.asksFor === st.id || r.historyWith === st.id).length;

/** Whether a guest's visit was a vision quest that worked. */
const questDone = (g: Guest, healed: boolean) => healed && conditionOf(g.condition).modality === VISION_QUEST;

/**
 * Once a visit is over and reviewed: a regular grows more loyal or less, by the stars they gave it, and is due back in a
 * while, unless that was the last straw. Anyone else who enjoyed it may become a regular, and anyone a vision quest
 * healed does.
 */
export function afterVisit(ctx: SimContext, g: Guest, stars: number, healed: boolean) {
  const s = ctx.s;
  const quest = questDone(g, healed);
  // a guest asked back free and healed is won back: a regular from now on, and a loyal one, as a vision quest makes
  const wonBack = healed && g.comp !== undefined;
  const r = regularOf(s, g);
  if (r) {
    const before = loyaltyLevel(r.loyalty);
    r.loyalty = clamp(r.loyalty + loyaltyChange(stars), 0, 100);
    if (quest) r.loyalty = Math.max(r.loyalty, VISION_LOYALTY);
    if (wonBack) r.loyalty = Math.max(r.loyalty, WON_BACK_LOYALTY);
    // let down so badly they would stop coming, a regular who leaves a complaint keeps their place until it is settled
    if (r.loyalty <= 0 && complains(g)) return;
    if (r.loyalty <= 0) {
      s.regulars = s.regulars.filter((o) => o !== r);
      toast(ctx, `${r.name} has had enough, and will not be coming back.`, 'bad', undefined, 'ui-heart-broken');
      return;
    }
    r.due = s.day + returnGap(r);
    rememberName(ctx, r, g, healed);
    rememberHistory(ctx, r, g);
    const after = loyaltyLevel(r.loyalty);
    if (after !== before && after !== 'regular' && (before === 'regular' || after === 'devoted'))
      toast(
        ctx,
        after === 'devoted'
          ? `${r.name} is devoted to the center now, and tips well.`
          : `${r.name} has grown loyal: more patient, and they tip.`,
        'good',
        undefined,
        'ui-loyal',
      );
    return;
  }
  // the Instructor who led a class-goer's class makes a regular of them more often or less, as their perk has it
  const odds = g.ledBy ? perkProduct(staffById(ctx, g.ledBy), 'regulars') : 1;
  if (!quest && !wonBack && (!takesToPlace(g.id, stars, odds) || s.regulars.length >= REGULARS_MAX)) return;
  const added: Regular = {
    id: g.id,
    name: g.name,
    look: { ...g.look },
    visits: 1,
    loyalty: quest ? VISION_LOYALTY : wonBack ? WON_BACK_LOYALTY : REGULAR_LOYALTY,
    due: 0,
    // a machine's own ailment is not one to have twice: its guests come for the machine
    ...(!g.classDay && !MODALITIES[conditionOf(g.condition).modality].machine && { usual: g.condition }),
  };
  added.due = s.day + returnGap(added);
  rememberName(ctx, added, g, healed);
  rememberHistory(ctx, added, g);
  s.regulars.push(added);
  emit(ctx, { type: 'float', text: 'Will be back', x: g.x, y: g.y, kind: 'good' });
  tipOnce(
    ctx,
    'regulars',
    `${g.name} enjoyed their visit and will be back as a regular. Look after regulars and they grow loyal: more patient, and they tip. See them all under Stats.`,
    'good',
  );
}
