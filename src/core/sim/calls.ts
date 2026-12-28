// House calls: now and then someone asks for a practitioner to come to them for a day or more. Whoever goes is away
// from the center until they are back, and the fee, more for a higher rank, is paid when they are.

import {
  CALL_CLIENTS,
  CALL_GAP_MAX,
  CALL_GAP_MIN,
  CALL_OFFER_DAYS,
  CALL_PER_DAY,
  CALL_RANK_BONUS,
  centerOf,
  type Discipline,
  DISCIPLINE_ORDER,
  DISCIPLINES,
  MODALITIES,
  type Modality,
  MODALITY_ORDER,
  ROLES,
} from '../data';
import { tuning } from '../difficulty';
import { capital, money } from '../format';
import { irnd, pick, random } from '../random';
import type { GameState, HouseCall, Staff } from '../state/types';
import { gainXp } from './careers';
import { guestById, lobbyTile, say, staffById, streetTile } from './chars';
import { isClassLead } from './classes';
import type { SimContext } from './context';
import { earn, priceFor } from './economy';
import { emit, tipOnce, toast } from './events';
import { worsening } from './lines';
import { canWalkTo, goTo, halt } from './movement';
import { staffIdle } from './posts';
import { isLeadStation, sessionState, stationStaff } from './sessions';
import { offered, unlocked } from './treatments';
import { conditionDays } from './worsening';

/** Experience from a house call. */
export const CALL_XP = 3;

/**
 * What a house call pays if this member of staff goes: more for each rank above the first, and at the center's prices,
 * the overall level and, for a call that asks for a technique, that technique's own.
 */
export function callFee(s: GameState, call: HouseCall, st: Staff): number {
  return Math.round(callBase(call, st) * callPrices(s, call.modality ?? 'level'));
}

/** What a house call pays at standard prices if this member of staff goes. */
const callBase = (call: HouseCall, st: Staff) => call.perDay * call.days * (1 + CALL_RANK_BONUS * (st.skill - 1));

/** The prices a house call is paid at: the overall level, or a technique's own. */
const callPrices = (s: GameState, by: Modality | 'level') => (by === 'level' ? s.priceLevel : priceFor(s, by));

/** Whether this member of staff could go on a house call: in its discipline, trained in what it asks, and free. */
export function canGo(st: Staff, call: HouseCall): boolean {
  if (ROLES[st.role].discipline !== call.discipline) return false;
  if (call.modality && !st.quals.includes(call.modality)) return false;
  // someone who has taken one and is finishing a treatment before they go has no more to give
  if (st.call) return false;
  return !['leaving', 'arriving', 'training', 'toTrain', 'toCall', 'away'].includes(st.state);
}

/** What a house call costs at home: the guests waiting in a practitioner's line, and the days the worst of them has. */
export interface CallCost {
  waiting: number;
  worstDays: number | null;
}

/**
 * What it costs at home if this member of staff goes on a house call: the guests waiting in the lines of the stations
 * they work, whose conditions go on worsening while they are away, and how many days the worst of them has left.
 */
export function callCost(ctx: SimContext, st: Staff): CallCost {
  const posts = ctx.s.items.filter((it) => it.queue.length && stationStaff(ctx, it) === st);
  const waiting = ctx.s.guests.filter((g) => worsening(g) && posts.some((it) => it.queue.includes(g.id)));
  const worst = waiting.length ? Math.min(...waiting.map(conditionDays)) : null;
  return { waiting: waiting.length, worstDays: worst };
}

/** Who could go on the house call on offer. */
export function whoCanGo(ctx: SimContext, call: HouseCall): Staff[] {
  return ctx.s.staff.filter((st) => canGo(st, call));
}

/** A house call for a discipline the center offers and has someone in, sometimes asking for one technique. */
export function makeCall(ctx: SimContext): HouseCall | null {
  const s = ctx.s;
  const disciplines = DISCIPLINE_ORDER.filter(
    (d): d is Discipline =>
      offered(ctx, d) && s.staff.some((st) => ROLES[st.role].discipline === d && st.state !== 'leaving'),
  );
  if (!disciplines.length) return null;
  const discipline = pick(s, disciplines);
  // a machine does not travel, so a house call never asks for one, nor for a technique nobody here is trained in
  const techniques = MODALITY_ORDER.filter(
    (m) =>
      MODALITIES[m].discipline === discipline &&
      !MODALITIES[m].machine &&
      unlocked(ctx, m) &&
      s.staff.some((st) => st.state !== 'leaving' && st.quals.includes(m)),
  );
  const asks = techniques.length > 1 && random(s) < 0.5 ? pick(s, techniques) : undefined;
  const clients = [...CALL_CLIENTS, ...(centerOf(s).calls?.clients ?? [])];
  return {
    client: pick(s, clients),
    days: irnd(s, 1, 3),
    perDay: CALL_PER_DAY,
    discipline,
    ...(asks && { modality: asks }),
    deadline: s.day + CALL_OFFER_DAYS,
  };
}

/** The words for who a house call wants: a role, and the technique if it asks for one. */
export function callWants(call: HouseCall): string {
  const role = ROLES[DISCIPLINES[call.discipline].role].name;
  return call.modality ? `${role} trained in ${MODALITIES[call.modality].name}` : role;
}

/** What a member of staff at their post would finish before setting off on a house call. */
export type CallWait = 'treatment' | 'class' | 'session';

/**
 * What this member of staff is in the middle of, to finish before they set off on a house call: a guest on their table,
 * a class under way, or guests lying on the mats for a sound bath, which plays for them at once (`updateSession`).
 * Null if they are free to go now, a guest only called over included.
 */
export function callWait(ctx: SimContext, st: Staff): CallWait | null {
  if (st.state !== 'atPost') return null;
  const it = ctx.world.item(st.post);
  if (it?.staffId !== st.id || !ctx.world.usable(it)) return null;
  if (isClassLead(it)) return it.progress > 0 ? 'class' : null;
  if (isLeadStation(it)) return sessionState(ctx, it).lying ? 'session' : null;
  return guestById(ctx, it.serving)?.state === 'served' ? 'treatment' : null;
}

/**
 * Send someone on the house call on offer. False if they cannot go. Someone in the middle of a treatment finishes it,
 * calls nobody more, and sets off once it is done (`setOff`).
 */
export function acceptCall(ctx: SimContext, staffId: number): boolean {
  const s = ctx.s;
  const call = s.callOffer;
  const st = staffById(ctx, staffId);
  if (!call || !st || !canGo(st, call)) {
    emit(ctx, { type: 'sfx', name: 'error' });
    return false;
  }
  // the way out is found before they are stood down, so a call they cannot get to leaves them at what they were doing
  const [x, y] = streetTile(s, ctx.world.building, ctx.world.w);
  if (!canWalkTo(ctx, st, x, y)) {
    emit(ctx, { type: 'sfx', name: 'error' });
    return false;
  }
  const wait = callWait(ctx, st);
  // priced on the way back, so a price raised for the days away and dropped again is not paid for
  st.call = {
    client: call.client,
    days: call.days,
    back: s.day + call.days,
    fee: callBase(call, st),
    pricedBy: call.modality ?? 'level',
    ...(wait && { due: call }),
  };
  say(st, 'bubble-house-call', 3);
  s.callOffer = null;
  const days = `${call.days} day${call.days === 1 ? '' : 's'}`;
  const about = { kind: 'staff', id: st.id } as const;
  if (wait) {
    toast(ctx, `${st.name} will set off for ${call.client} once this ${wait} is done, for ${days}.`, 'info', about);
    return true;
  }
  setOff(ctx, st);
  toast(ctx, `${st.name} is off to ${call.client} for ${days}.`, 'info', about);
  return true;
}

/**
 * Set off on the house call taken: stood down from whatever they were at, and on their way to the street. If the way
 * out has been lost since it was taken, they are simply gone, as they are simply back if the way in is lost.
 */
export function setOff(ctx: SimContext, st: Staff) {
  if (st.call) delete st.call.due;
  staffIdle(ctx, st);
  st.state = 'toCall';
  const [x, y] = streetTile(ctx.s, ctx.world.building, ctx.world.w);
  if (!goTo(ctx, st, x, y)) leaveForCall(ctx, st);
}

/**
 * Take back the house call someone has not yet set off on, as they leave for good: it goes back on offer, with at least
 * a day left to find someone else, unless another has come up meanwhile.
 */
export function withdrawCall(ctx: SimContext, st: Staff) {
  const due = st.call?.due;
  if (!due) return;
  st.call = null;
  ctx.s.callOffer ??= { ...due, deadline: Math.max(due.deadline, ctx.s.day + 1) };
}

/** Turn the house call on offer down. */
export function declineCall(ctx: SimContext) {
  ctx.s.callOffer = null;
}

/** Someone on their way to a house call is out of the door: the days away count from now. */
export function leaveForCall(ctx: SimContext, st: Staff) {
  halt(st);
  st.state = 'away';
  if (st.call) st.call.back = ctx.s.day + st.call.days;
}

/** Bring someone back from a house call: in from the street, a little tired, paid, and the wiser for it. */
export function returnFromCall(ctx: SimContext, st: Staff) {
  const call = st.call;
  if (!call) return;
  const [x, y] = streetTile(ctx.s, ctx.world.building, ctx.world.w);
  st.x = x + 0.5;
  st.y = y + 0.5;
  st.tx = x;
  st.ty = y;
  st.state = 'arriving';
  st.energy = Math.max(0, st.energy - 25);
  gainXp(ctx, st, CALL_XP);
  const [lx, ly] = lobbyTile(ctx.s, ctx.world.building);
  // and if the lobby cannot be reached from the street, they are simply there
  if (!goTo(ctx, st, lx, ly)) {
    st.x = lx + 0.5;
    st.y = ly + 0.5;
    st.tx = lx;
    st.ty = ly;
    st.state = 'idle';
  }
  const fee = call.pricedBy ? Math.round(call.fee * callPrices(ctx.s, call.pricedBy)) : call.fee;
  earn(ctx, fee, 'calls', x, y);
  toast(ctx, `${st.name} is back from ${call.client}: ${money(fee)} for the house call.`, 'good', {
    kind: 'staff',
    id: st.id,
  });
  st.call = null;
}

/** Offer a house call when one is due, and let an offer lapse when its time is up. */
export function updateCalls(ctx: SimContext) {
  const s = ctx.s;
  if (s.callOffer && s.day >= s.callOffer.deadline) {
    toast(ctx, `${capital(s.callOffer.client)} found someone else for their house call.`, 'info');
    s.callOffer = null;
  }
  if (s.callOffer || !s.open || s.day < s.nextCall) return;
  const often = centerOf(s).calls?.often ?? 1;
  s.nextCall = s.day + (irnd(s, CALL_GAP_MIN, CALL_GAP_MAX) / often) * tuning(s, 'chances');
  const call = makeCall(ctx);
  if (!call) return;
  s.callOffer = call;
  emit(ctx, { type: 'sfx', name: 'announce' });
  tipOnce(
    ctx,
    'house-call',
    'A house call sends someone out for a day or more, for a fee that rises with their rank and with your prices. Their station stands empty while they are away.',
  );
}
