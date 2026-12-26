// Items: their models, the small effects that bring them to life, and the progress bars over busy stations.

import * as THREE from 'three';

import type { SceneIconId } from '../core/data';
import { HAMPER_SIZE, ITEMS, type ItemType } from '../core/data';
import { mishapCarrier, mishapHolder } from '../core/sim/mishaps';
import type { Sim } from '../core/sim/sim';
import { itemHeat } from '../core/sim/warmth';
import type { Item } from '../core/state/types';
import { itemCenter, onWall } from '../core/world';
import { animateCeremony } from './ceremony';
import { disposeOwned, owned } from './disposal';
import { applyGag } from './gags/apply';
import { gagFrame } from './gags/beats';
import { GagClock } from './gags/clock';
import { GAGS } from './gags/scripts';
import { type GlowLayer, NO_HALO } from './glow';
import { ghostHung, hangPlace, placeHung } from './hung';
import { animateCues, type CueCondition, NOISE_CUE, STOP_LOOKS, unlitShare, usedNoise, wearLight } from './item-cues';
import { powerOut } from './lighting';
import { itemMarkers } from './markers';
import { iconTexture } from './models/icons';
import { buildItem } from './models/items';
import { SPILL_SPEED, spillRuns } from './models/items/fountain';
import { IDLE_CLOCK } from './models/items/idle';
import { soilLinens } from './models/linens';
import { partsOf } from './models/parts';
import { upgradePlate } from './models/plate';
import { MARKER_PX, readable } from './readable';
import { type Turn, turnAngle } from './turn';

/** Position and turn an item's model to match its tile and rotation. */
export function placeItemModel(model: THREE.Object3D, type: ItemType, x: number, y: number, rot: number) {
  const [cx, cy] = itemCenter({ type, x, y, rot });
  model.position.set(cx, 0, cy);
  model.rotation.y = (-rot * Math.PI) / 2;
}

/** What is on fire this frame, and what of it is being put out. */
interface Fire {
  burning: ReadonlySet<number>;
  hosed: ReadonlyMap<number, number>;
}

/**
 * What an item's moving parts follow: how watered or hot it is (or how full, for a hamper), how dirty it is or its
 * linens, whether it is scanning, how worn, whether a guest is using it and how hard it is heating or cooling.
 */
export interface ItemCondition extends CueCondition {
  water: number;
  scanning: boolean;
  /** How many trophies the center has won, each shown as a cup in a trophy cabinet. */
  trophies: number;
  /** How many complaints are waiting for an answer, each a pink slip on the Reception Desk's spike. */
  complaints: number;
}

/** The green of a plant's leaves and of a living wall's moss when watered, as red, green and blue. */
const LEAF = [0.34, 0.66, 0.35] as const;
const MOSS = [0.37, 0.62, 0.29] as const;
/** The brown they dry out to. */
const DRY = [0.62, 0.5, 0.25] as const;

/** The color of something living, from its own green when watered toward brown as it dries out. */
function dryColor(water: number, green: readonly [number, number, number]): THREE.Color {
  const k = Math.min(1, water / 40);
  return new THREE.Color().setRGB(
    green[0] * k + DRY[0] * (1 - k),
    green[1] * k + DRY[1] * (1 - k),
    green[2] * k + DRY[2] * (1 - k),
    THREE.SRGBColorSpace,
  );
}

/**
 * Wilting leaves, glowing stones, a sweeping scanner ring, a fountain's running water, drifting smoke, blinking lights,
 * grubby linens, chimes and a clock's hands, fluttering flags and browning moss; and the cues of wear, dirt, noise and
 * warmth (see item-cues.ts).
 */
export function animateItemParts(model: THREE.Object3D, it: ItemCondition, t: number) {
  const { leaf, glow, ring, orb, spill, puffs, led, cups, slips, linens, heap, flames, chimes, hands, flags, moss } =
    partsOf(model);
  // the leaves, fish, flames and glows that idle on the graphics card keep this clock
  IDLE_CLOCK.value = t;
  if (leaf) {
    // a plant browns and droops as it dries out
    leaf.color.copy(dryColor(it.water, LEAF));
    model.scale.y = 0.82 + 0.18 * Math.min(1, it.water / 40);
  }
  // a stone warmer cools with its water, and goes cold with the power off
  if (glow) glow.emissiveIntensity = it.stopped === 'off' ? 0 : (it.water / 100) * 1.4;
  if (ring) {
    ring.position.y = it.scanning ? 0.8 + Math.sin(t * 3.5) * 0.6 : 0.2;
    ring.visible = it.wear < 100;
  }
  if (orb) orb.position.y = 0.9 + Math.sin(t * 3 + it.id) * 0.035;
  // frozen water stands still where it was
  if (spill && it.stopped !== 'frost') {
    // bright runs go down the falling water, the foam where it lands churns, and rings spread from the orb to the rim
    spillRuns().offset.y = (t * SPILL_SPEED) % 1;
    const churn = Math.sin(t * 9 + it.id) * 0.5 + Math.sin(t * 13.7 + it.id * 2) * 0.5;
    spill.foam.scale.set(1 + churn * 0.012, 0.45 + churn * 0.1, 1 + churn * 0.012);
    // white froth, drawn without light, dims with the room in a power cut
    const froth = unlitShare(it);
    (spill.foam.material as THREE.MeshBasicMaterial).opacity = 0.55 + churn * 0.12;
    (spill.foam.material as THREE.MeshBasicMaterial).color.setScalar(froth);
    spill.rings.forEach((r, i) => {
      const f = (((t * 0.7 + i / 2 + it.id * 0.37) % 1) + 1) % 1;
      r.scale.setScalar(0.1 + f * 0.13);
      (r.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.min(1, f * 5) * (1 - f);
      (r.material as THREE.MeshBasicMaterial).color.setScalar(froth);
    });
  }
  // drifting smoke or scent, until a mishap stops it
  if (puffs) puffs.visible = !it.stopped;
  puffs?.children.forEach((p, i) => {
    const f = (t * 0.5 + i / 3 + it.id * 0.13) % 1;
    p.position.set(Math.sin(f * 5 + i) * 0.08, f * 0.6, 0);
    p.scale.setScalar(0.4 + f * 0.9);
  });
  if (led) wearLight(led, it.wear, it.id, Math.sin(t * 5 + it.id) > 0 ? 1.4 : 0.1, t, it.stopped === 'off');
  cups?.forEach((cup, i) => (cup.visible = i < it.trophies));
  slips?.forEach((slip, i) => (slip.visible = i < it.complaints));
  if (linens) soilLinens(linens, it.dirt);
  if (heap) {
    // the soiled linens rise up the basket as it fills
    const full = Math.min(1, it.water / HAMPER_SIZE);
    heap.visible = full > 0;
    heap.position.y = 0.45 + full * 0.27;
  }
  // each flame leaps and dies back on its own beat
  flames?.forEach((f, i) => {
    f.scale.y = 0.8 + Math.sin(t * (7 + i * 1.7) + i * 2 + it.id) * 0.2 + Math.sin(t * 13 + i) * 0.08;
  });
  // chimes sway in a breeze nobody else can feel, each tube a little out of step
  chimes?.forEach((c, i) => {
    c.rotation.z = Math.sin(t * 1.6 + i * 1.3 + it.id) * 0.12;
    c.rotation.x = Math.sin(t * 1.1 + i * 0.7) * 0.08;
  });
  // a clock's hands go round faster than the real thing, so it can be seen to be going
  hands?.forEach((h, i) => (h.rotation.z = -(t + it.id * 7) * (i ? 0.01 : 0.12)));
  // prayer flags lift and settle in turn, as a breeze runs along the string
  flags?.forEach((f, i) => (f.rotation.x = -0.25 - Math.sin(t * 2.2 - i * 0.7 + it.id) * 0.2));
  // a living wall browns as it dries out, as a plant does, but stays where it hangs
  if (moss) moss.color.copy(dryColor(it.water, MOSS));
  animateCues(model, it, t);
}

// every progress bar is drawn with the same few pieces, so a bar costs nothing to make or throw away
const BAR_BACK = new THREE.BoxGeometry(1.06, 0.2, 0.05);
const BAR_FILL = new THREE.BoxGeometry(1, 0.14, 0.07);
const BAR_BACK_MAT = new THREE.MeshBasicMaterial({ color: 0x2f4858 });
const BAR_FILL_MAT = new THREE.MeshBasicMaterial({ color: 0x3ddc84 });

/**
 * Which way a progress bar faces at a turn of the camera, about the upright: square to the camera, so it reads at its
 * full width from every side and fills from the left.
 */
export const barAngle = (turn: Turn) => Math.PI / 4 + turnAngle(turn);

/** How high a progress bar sits over most stations, and the most a marker over an item bobs below it. */
const BAR_Y = 2.1;
const MARKER_Y = 1.9;

export class ItemsLayer {
  private items = new Map<number, { group: THREE.Group; key: string; top: number }>();
  private bars = new Map<number, { group: THREE.Group; fill: THREE.Mesh }>();
  /** How far round the camera is, which says which walls stand tall for what hangs on them. */
  private turn: Turn = 0;

  constructor(
    private scene: THREE.Scene,
    private sim: Sim,
    private gags: GagClock = new GagClock(),
    /** The halos round whatever gives light, which the view keeps and draws Full. */
    private glow?: GlowLayer,
  ) {}

  /** Every item's model, for picking. */
  models(): THREE.Object3D[] {
    return [...this.items.values()].map((i) => i.group);
  }

  /**
   * Turn the camera: what hangs on a wall shows as a ghost of itself on the walls now cut low, and solid on the rest,
   * and the progress bars turn to face it.
   */
  setTurn(turn: Turn) {
    this.turn = turn;
    for (const bar of this.bars.values()) bar.group.rotation.y = barAngle(turn);
    this.sync();
  }

  /**
   * Build a model for any item that is new, has moved or been upgraded, and remove the ones that are gone. Returns the
   * models of the items new or moved, which settle into place.
   */
  sync(): THREE.Group[] {
    const liveItems = new Set<number>();
    const landed: THREE.Group[] = [];
    for (const it of this.sim.s.items) {
      liveItems.add(it.id);
      const hung = onWall(it.type) ? hangPlace(this.sim.world, it, this.turn) : null;
      const key = `${it.type},${it.x},${it.y},${it.rot},${it.level},${it.pattern ?? ''},${hung ? hung.tall : ''}`;
      if (this.items.get(it.id)?.key === key) continue;
      const old = this.items.get(it.id);
      // built again where it was, upgraded or for a turn of the camera, it has not landed anywhere
      const moved = !old?.key.startsWith(`${it.type},${it.x},${it.y},${it.rot},`);
      if (old) {
        this.scene.remove(old.group);
        this.glow?.remove(old.group);
        disposeOwned(old.group);
      }
      const model = buildItem(it.type, { pattern: it.pattern, center: this.sim.s.center, id: it.id });
      const group = hung && !hung.tall ? ghostHung(model) : model;
      const plate = upgradePlate(it.type, it.level);
      if (plate) group.add(plate);
      if (hung) placeHung(group, hung);
      else placeItemModel(group, it.type, it.x, it.y, it.rot);
      group.traverse((o) => (o.userData.itemId = it.id));
      this.scene.add(group);
      if (!NO_HALO.has(it.type)) this.glow?.add(group);
      // a machine stands taller than anything else, so its bar and markers go over the top of it
      const top = new THREE.Box3().setFromObject(model).max.y;
      this.items.set(it.id, { group, key, top });
      if (moved) landed.push(group);
    }
    for (const [id, it] of this.items) {
      if (liveItems.has(id)) continue;
      this.scene.remove(it.group);
      this.glow?.remove(it.group);
      disposeOwned(it.group);
      this.items.delete(id);
      // and its bar, in case it was taken away mid-session
      const bar = this.bars.get(id);
      if (bar) this.scene.remove(bar.group);
      this.bars.delete(id);
    }
    this.gags.prune(liveItems);
    return landed;
  }

  /**
   * Build every item's model again, for a change of the Graphics setting, which sets which parts idle. They are built
   * where they stood, so none of them lands.
   */
  rebuild() {
    for (const it of this.items.values()) it.key = '';
    this.sync();
  }

  /**
   * Update what changes from frame to frame: effects, progress bars and markers for broken or filthy items. Something on
   * fire shows its flames, not a wrench: the wrench comes once the fire is out.
   */
  animate(t: number) {
    const busy = new Set<number>();
    const rattled = this.sim.rattledRooms();
    const dark = powerOut(this.sim.s.mishap, !!mishapHolder(this.sim.s));
    const marked = itemMarkers(this.sim.s.items);
    const fire: Fire = { burning: new Set(this.sim.s.blazes.map((b) => b.item)), hosed: this.sim.beingPutOut() };
    for (const it of this.sim.s.items) {
      const model = this.items.get(it.id)?.group;
      if (!model) continue;
      const shade = dark && this.sim.world.inside(it.x, it.y) ? 1 : 0;
      this.effects(it, model, t, rattled.size > 0 && rattled.has(this.sim.world.zoneAt(it.x, it.y)), shade, fire);
      const broken = marked.get(it.id) === 'marker-broken' && !fire.burning.has(it.id);
      this.marker(model, it, 'wrench', 'marker-broken', broken, t);
      this.marker(model, it, 'flies', 'marker-filthy', marked.get(it.id) === 'marker-filthy', t);
      if (it.serving && it.progress > 0) {
        busy.add(it.id);
        this.bar(it);
      }
    }
    for (const [id, bar] of this.bars) {
      if (busy.has(id)) continue;
      this.scene.remove(bar.group);
      this.bars.delete(id);
    }
  }

  /**
   * The touches particular to each kind of item, and the props laid on a guest during a session, with its room rattled
   * or not, as far in the dark of a power cut as it stands, and on fire or not.
   */
  private effects(it: Item, model: THREE.Object3D, t: number, rattled: boolean, shade: number, fire: Fire) {
    const burning = fire.burning.has(it.id);
    animateItemParts(
      model,
      {
        id: it.id,
        type: it.type,
        water: it.water,
        dirt: it.dirt,
        wear: it.wear,
        scanning: it.serving > 0 && it.progress > 0,
        inUse: this.guestUsing(it),
        running: this.running(it),
        rattled,
        trophies: this.sim.s.trophies.length,
        complaints: it.type === 'reception_desk' ? this.sim.openComplaints().length : 0,
        stopped: this.stopped(it),
        shade,
        burning,
        ...(burning && fire.hosed.has(it.id) && { hosed: fire.hosed.get(it.id) ?? 0 }),
        burnt: !!it.burnt,
      },
      t,
    );
    const { session, ceremony } = partsOf(model);
    // props on the guest during a session, but only when it is being done properly:
    // no hot stones without a hot warmer, no cups from untrained hands
    if (session) {
      const guest = it.progress > 0.04 ? this.sim.guest(it.serving) : undefined;
      const mod = guest?.state === 'served' ? this.sim.modalityOf(guest) : undefined;
      const showing = mod && !this.sim.deliveryProblem(it, this.sim.staff(it.staffId), mod) ? mod.id : '';
      for (const [key, prop] of Object.entries(session)) prop.visible = key === showing;
    }
    if (ceremony) animateCeremony(ceremony, it.progress, t, it.id);
    // a machine plays its gag, in step with the guest inside it
    const script = GAGS[it.type];
    const input = script && this.gags.input(this.sim, it, t);
    if (script && input) applyGag(model, gagFrame(script, input), t);
    // a machine's glow goes out with the power, and with a fire
    const { shine } = partsOf(model);
    if (shine && (this.stopped(it) === 'off' || burning || it.burnt)) shine.emissiveIntensity = 0;
  }

  /** How the mishap under way shows on an item it has taken out of action, if it has. */
  private stopped(it: Item) {
    const m = this.sim.s.mishap;
    return m && this.sim.world.stoppedByMishap(it) ? STOP_LOOKS[m.kind] : undefined;
  }

  /** How high over an item its bar and markers go: as usual, or clear of the top of a machine, which stands taller. */
  private over(it: Item, usual: number): number {
    if (!ITEMS[it.type].machine) return usual;
    return Math.max(usual, (this.items.get(it.id)?.top ?? 0) + 0.35);
  }

  /**
   * Whether a guest is using something loud: at its station or in one of its places, or, for something that sounds in
   * a group session, while the session plays. Quiet things are not asked.
   */
  private guestUsing(it: Item): boolean {
    if (usedNoise(it.type) < NOISE_CUE) return false;
    if (ITEMS[it.type].sessionNoise) return this.sim.sessionPlaying(it);
    if (it.serving && this.sim.guest(it.serving)) return true;
    return it.users.some((id) => id > 0 && !!this.sim.guest(id));
  }

  /**
   * How hard something is running, from 0 to 1: a generator flat out while it carries the center through a mishap; a
   * heater or air conditioner not at all once broken, in a power cut or a freeze, or with the weather switched off, and
   * on a thermostat only as hard as the weather calls for.
   */
  private running(it: Item): number {
    if (it === mishapCarrier(this.sim.s)) return 1;
    if (!this.sim.s.weatherOn || !itemHeat(it) || this.sim.world.stoppedByMishap(it)) return 0;
    return this.sim.thermostatShare(it);
  }

  /** Bob a marker over an item that needs a Caretaker: a wrench when broken, flies when filthy. */
  private marker(
    model: THREE.Object3D,
    it: Item,
    key: 'wrench' | 'flies',
    icon: SceneIconId,
    show: boolean,
    t: number,
  ) {
    const parts = partsOf(model);
    let sprite = parts[key];
    if (show && !sprite) {
      sprite = new THREE.Sprite(
        owned(new THREE.SpriteMaterial({ map: iconTexture(icon, true), transparent: true, depthTest: false })),
      );
      readable(sprite, 0.7, MARKER_PX);
      sprite.renderOrder = 9;
      sprite.userData.itemId = it.id;
      model.add(sprite);
      parts[key] = sprite;
    }
    if (sprite) {
      sprite.visible = show;
      sprite.position.y = this.over(it, MARKER_Y) + Math.sin(t * 4 + it.id) * 0.06;
    }
  }

  /** Show how far along the service at a station is. */
  private bar(it: Item) {
    let bar = this.bars.get(it.id);
    if (!bar) {
      const group = new THREE.Group();
      const back = new THREE.Mesh(BAR_BACK, BAR_BACK_MAT);
      const fill = new THREE.Mesh(BAR_FILL, BAR_FILL_MAT);
      group.add(back, fill);
      group.rotation.y = barAngle(this.turn);
      const [cx, cy] = itemCenter(it);
      group.position.set(cx, this.over(it, BAR_Y), cy);
      this.scene.add(group);
      bar = { group, fill };
      this.bars.set(it.id, bar);
    }
    const p = Math.min(1, it.progress);
    bar.fill.scale.x = Math.max(0.02, p);
    bar.fill.position.x = -(1 - p) / 2;
  }
}
