// People: a clay figure for every guest and member of staff, dressed for the day and posed each frame.

import type * as THREE from 'three';

import { conditionOf, DAY_SECONDS, type ItemDef, ITEMS, ROLES, SIDEWALK_Y } from '../core/data';
import { streetEnds } from '../core/sim/chars';
import { stripped } from '../core/sim/runaways';
import type { Sim } from '../core/sim/sim';
import type { Char, Guest } from '../core/state/types';
import { type Act, actOf, itemIdAt, lyingAt } from './acts';
import { BUBBLE_STANDING } from './bubbles';
import { prefersReducedMotion } from './camera-math';
import { Crowd, type Viewpoint } from './crowd';
import { disposeOwned } from './disposal';
import { applyGuestGag } from './gags/apply';
import { gagFrame } from './gags/beats';
import { GagClock } from './gags/clock';
import { GAGS } from './gags/scripts';
import { Gawkers, type Onlooker, type Spectacle } from './gawp';
import { showBare } from './models/bare';
import { bubbleHeight, buildCharacter, type CharRig } from './models/character';
import { outerwearOn, outfitOf, weatherKey, weatherOf } from './models/wardrobe';
import { keepApart, type Placed, showMotion, type Shown } from './motion';
import { poseChar, type WorkStyle } from './pose';

/** Over how many tiles of pavement people grow from nothing, or shrink away, where they arrive and leave. */
const FADE_TILES = 1;

/** How long after an accident on the floor it is still something to look at, in game days. */
const ACCIDENT_NEWS_DAYS = 0.6;

/**
 * Where each person on show is drawn this frame, by id, which can be a little way from where the sim has them as they
 * climb on and off things or step aside: for the ring under someone selected and the halos, to stay under them. `lift`
 * is how much higher than most their bubble sits, raised over a symptom standing up out of the head, for the marker
 * over them to clear it too.
 */
export const drawnAt = new Map<number, { x: number; y: number; z: number; lie: boolean; lift: number }>();

/**
 * How big someone is drawn, from 0 to 1: on the pavement, they grow from nothing over the first tile from where people
 * arrive, and shrink away over the last tile to where they leave, rather than popping in and out of sight there.
 */
export function streetFade(x: number, y: number, ends: readonly number[]): number {
  if (Math.floor(y) !== SIDEWALK_Y) return 1;
  const d = Math.min(...ends.map((e) => Math.abs(x - (e + 0.5))));
  return Math.min(1, d / FADE_TILES);
}

export class PeopleLayer {
  private chars = new Map<number, CharRig>();
  private crowd: Crowd;
  /** The day staff were last dressed for, to dress them again when it changes. */
  private dressedFor = '';
  /** Who has looked at what, and how often. */
  private gawkers = new Gawkers();

  constructor(
    private scene: THREE.Scene,
    private sim: Sim,
    private gags: GagClock = new GagClock(),
  ) {
    this.crowd = new Crowd(scene);
  }

  /** The invisible shape around each person that a click lands on. */
  picks(): THREE.Object3D[] {
    return [...this.chars.values()].map((r) => r.pick);
  }

  /** Give everyone a figure, pose them for this frame and remove those who have left. */
  update(t: number, dt: number) {
    // whoever arrives now is dressed for the day, and staff are dressed again as it changes
    const weather = weatherOf(this.sim.s);
    const day = weatherKey(weather);
    const redress = day !== this.dressedFor;
    this.dressedFor = day;
    // asked for less motion, people walk with less bob and sway
    const calm = prefersReducedMotion();
    const live = new Set<number>();
    const ends = streetEnds(this.sim.world.building, this.sim.world.w);
    // the front door, between its two tiles in the front wall, that a guest who is fed up with waiting turns toward
    const {
      door: [left, right],
      front,
    } = this.sim.world.building;
    const door = { x: (left + right + 1) / 2, y: front + 1 };
    // the rooms the Gong of Last Resort rattles through the wall this moment, whose people flinch: hardly ever any
    const rattled = this.sim.rattledRooms();
    const placed: (Placed & { rig: CharRig; sim: Char; at: ItemDef | undefined; seen: Shown })[] = [];
    for (const c of [...this.sim.s.guests, ...this.sim.s.staff, ...this.sim.s.visitors] as Char[]) {
      live.add(c.id);
      let rig = this.chars.get(c.id);
      if (!rig) {
        rig =
          c.kind === 'staff'
            ? buildCharacter(c.look, c.role, undefined, undefined, false, weather)
            : c.kind === 'visitor'
              ? buildCharacter(c.look, undefined, undefined, c.visit, false, weather)
              : // a class-goer is here for a class, and shows no symptoms; a guest asked back comes in the center's robe
                buildCharacter(
                  c.look,
                  undefined,
                  c.classDay ? undefined : conditionOf(c.condition).visual,
                  undefined,
                  c.comp !== undefined,
                  weather,
                );
        rig.pick.userData.charId = c.id;
        rig.pick.userData.charKind = c.kind;
        this.scene.add(rig.group);
        // the smoke from a bundle of sage hangs in the room, not on whoever is carrying it
        if (rig.smoke) this.scene.add(rig.smoke);
        this.chars.set(c.id, rig);
      } else if (redress && c.kind === 'staff') rig.clothes.wear(outfitOf(c.look, weather, c.role));
      const at = this.itemAt(c);
      // where they are shown, climbing on or off where they lie rather than popping there
      const bed = c.kind === 'guest' ? at?.access.find((a) => a.pose === 'lie')?.lie : undefined;
      const seen = showMotion(rig.motion, c, t, dt, lyingAt(c, at), bed);
      // someone away on a house call is not here to be seen, or clicked
      if (c.kind === 'staff' && c.state === 'away') {
        rig.group.visible = rig.pick.visible = false;
        if (rig.smoke) rig.smoke.visible = false;
        continue;
      }
      // lying, sitting, up off the floor or at work, they keep their place, and others step round them
      const s = seen.c;
      const working = c.kind === 'staff' ? c.busy : !!actOf(c, at);
      const fixed = (s.pose !== 'walk' && s.pose !== 'stand') || s.h > 0.02 || seen.lying > 0 || working;
      placed.push({ m: rig.motion, c: s, fixed, rig, sim: c, at, seen });
    }
    keepApart(placed, dt);
    // on the game's clock, so a pause holds everyone mid-stare and a faster game keeps them up with the runner
    const gawping = this.gawkers.update(this.sim.s.day * DAY_SECONDS, this.spectacles(), this.onlookers(placed));
    for (const { rig, sim: c, at, seen } of placed) {
      const size = streetFade(seen.c.x, seen.c.y, ends);
      const shown = size > 0.02;
      rig.group.visible = shown;
      rig.pick.visible = shown;
      if (!shown && rig.smoke) rig.smoke.visible = false;
      if (!shown) {
        drawnAt.delete(c.id);
        continue;
      }
      // outerwear off to be treated, and back on to leave
      const outer = outerwearOn(rig.clothes.outer, seen.c);
      if (outer !== rig.clothes.outer) {
        rig.clothes.outer = outer;
        rig.clothes.dress();
      }
      poseChar(rig, seen.c, t, dt, {
        style: this.workStyle(c),
        door,
        act: this.actFor(c, at),
        lie: seen.lie,
        lying: seen.lying,
        up: seen.up,
        fours: seen.fours,
        hands: seen.hands,
        sat: seen.sat,
        gawp: gawping.get(c.id),
        mopping: this.mopping(c),
        rattled: rattled.size > 0 && rattled.has(this.sim.world.zoneAt(c.tx, c.ty)),
        calm,
      });
      rig.group.scale.setScalar(size);
      if (c.kind === 'guest') {
        this.inMachine(rig, c, t);
        // stripped off on a really bad trip, the chest hidden too on a woman
        showBare(rig, stripped(c), c.look.sex === 'female');
      }
      const { x, y, z } = rig.group.position;
      drawnAt.set(c.id, {
        x,
        y,
        z,
        lie: seen.c.pose === 'lie',
        lift: bubbleHeight(rig, seen.c.pose) - BUBBLE_STANDING,
      });
    }
    for (const [id, rig] of this.chars) {
      if (live.has(id)) continue;
      drawnAt.delete(id);
      this.scene.remove(rig.group);
      if (rig.smoke) this.scene.remove(rig.smoke);
      disposeOwned(rig.group);
      this.chars.delete(id);
    }
  }

  /**
   * What there is to look at this moment, nearly always nothing: anyone running round on a really bad trip, each room
   * with a fire in it, and any accident on the floor only just had.
   */
  private spectacles(): Spectacle[] {
    const { s, world } = this.sim;
    const out: Spectacle[] = [];
    for (const g of s.guests)
      if (g.state === 'running') out.push({ key: `run-${g.id}`, x: g.x, y: g.y, zone: world.zoneAt(g.tx, g.ty) });
    const alight = new Set<number>();
    for (const b of s.blazes) {
      const it = world.item(b.item);
      if (!it || alight.has(b.room)) continue;
      alight.add(b.room);
      out.push({ key: `fire-${b.room}`, x: it.x + 0.5, y: it.y + 0.5, zone: world.zoneAt(it.x, it.y) });
    }
    for (const l of s.litter)
      if (l.accident && l.at !== undefined && s.day - l.at < ACCIDENT_NEWS_DAYS)
        out.push({ key: `accident-${l.id}`, x: l.x + 0.5, y: l.y + 0.5, zone: world.zoneAt(l.x, l.y) });
    return out;
  }

  /** Everyone who might look: never the staff, nor a guest being treated, running round or mortified themselves. */
  private *onlookers(placed: readonly { sim: Char; seen: Shown }[]): Generator<Onlooker> {
    for (const { sim: c, seen } of placed) {
      if (c.kind === 'staff' || seen.c.pose === 'lie' || c.state === 'served' || c.state === 'running') continue;
      if (c.kind === 'guest' && c.feelings.includes('accident')) continue;
      const { x, y, facing, pose } = seen.c;
      yield { id: c.id, x, y, facing, still: pose !== 'walk', zone: this.sim.world.zoneAt(c.tx, c.ty) };
    }
  }

  /**
   * What someone is doing at the item they are at, as the acts have it, but for a Caretaker putting out a fire with no
   * Fire Extinguisher to hand, who beats it out instead of spraying it.
   */
  private actFor(c: Char, at: ItemDef | undefined): Act | undefined {
    const act = actOf(c, at);
    if (act !== 'hose' || c.kind !== 'staff') return act;
    const it = this.sim.s.items.find((i) => i.id === c.job?.id);
    const room = it && this.sim.world.roomOfItem(it);
    return room && this.sim.extinguisherNear(room) ? act : 'litter';
  }

  /** Whether a Caretaker is cleaning up flood water or a puddle of pee, which they mop rather than pick up. */
  private mopping(c: Char): boolean {
    if (c.kind !== 'staff' || c.role !== 'caretaker' || c.job?.kind !== 'litter') return false;
    const id = c.job.id;
    const mess = this.sim.s.litter.find((l) => l.id === id);
    return !!mess?.flood || mess?.accident === 'pee';
  }

  /**
   * A guest inside a machine moves with its gag: carried round, squashed, hidden inside it, and so on. So does a bored
   * guest having a ride on one.
   */
  private inMachine(rig: CharRig, g: Guest, t: number) {
    const id =
      g.state === 'served' || g.state === 'called'
        ? g.station
        : g.state === 'need' && g.needKind === 'play'
          ? g.claimItem
          : 0;
    const it = id ? this.sim.world.item(id) : undefined;
    const script = it && GAGS[it.type];
    if (!it || !script) {
      applyGuestGag(rig, {}, 0);
      return;
    }
    const input = this.gags.input(this.sim, it, t);
    applyGuestGag(rig, input ? gagFrame(script, input).guest : {}, it.rot);
  }

  /**
   * Hand everyone's parts, as posed for this frame, to the batches that draw them, as seen from a viewpoint. Call once
   * positions are final.
   */
  gather(view: Viewpoint) {
    this.crowd.gather(
      [...this.chars.values()].map((r) => r.group),
      view,
    );
  }

  /**
   * The item someone is at, as far as what they do there goes: the machine a guest has gone to for a drink, a snack or
   * a game, the Lounger they rest on after a treatment, the station a guest is being served at, or a member of staff's
   * post.
   */
  private itemAt(c: Char): ItemDef | undefined {
    const id = itemIdAt(c);
    const it = id ? this.sim.world.item(id) : undefined;
    return it && ITEMS[it.type];
  }

  /**
   * Which treatment a busy practitioner is giving, so each modality can move differently, or Qi Gong, for an
   * Instructor leading a class and the class-goers following.
   */
  private workStyle(c: Char): WorkStyle {
    if (c.kind === 'guest') {
      const spot = c.classDay && c.state === 'served' ? this.sim.world.item(c.station) : undefined;
      return spot && this.sim.classPlaying(spot) ? 'qigong' : null;
    }
    if (c.kind === 'staff' && c.busy && c.role === 'instructor') return 'qigong';
    if (c.kind !== 'staff' || !c.busy || !ROLES[c.role].discipline) return null;
    const post = this.sim.world.item(c.post);
    const guest = post && this.sim.servedAt(post);
    return guest ? conditionOf(guest.condition).modality : null;
  }
}
