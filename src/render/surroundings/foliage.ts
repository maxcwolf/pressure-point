// Leaves for the trees, shrubs and long grass drawn Full. A crown is a soft ball, as the game has always drawn it, covered in
// leaves laid like shingles: each a folded kite standing a little proud, so the outline is leafy, but lit mostly as the
// ball under it is, so a tree still reads as one soft shape. The rest are blades and fronds: ribbons bent along a curve
// and folded down their middle, seen from both sides.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { must } from '../../core/util';
import { blob, cached } from '../models/parts';
import { hash } from '../shared';

/** Triangles gathered one by one into a shape, each corner with a normal of its own. */
class Sheet {
  private at: number[] = [];
  private to: number[] = [];

  /** Add a triangle, each corner facing its own way. */
  tri(points: readonly THREE.Vector3[], normals: readonly THREE.Vector3[]) {
    for (let i = 0; i < 3; i++) {
      const p = must(points[i], 'corner');
      const n = must(normals[i], 'normal');
      this.at.push(p.x, p.y, p.z);
      this.to.push(n.x, n.y, n.z);
    }
  }

  /** The shape so far. */
  shape(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.to, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.at.length / 3) * 2), 2));
    return g;
  }
}

/** The angle leaves turn by from one to the next, which never lines up. */
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/**
 * A ball of leaves of radius 1: `count` leaves `long` and `wide`, the same for every ball of a seed. The leaves point
 * out and a little down, as they hang.
 */
export const leafBall = (seed: number, count = 96, long = 0.46, wide = 0.3) =>
  cached(`leaf-ball|${seed}|${count}|${long}|${wide}`, () => {
    const sheet = new Sheet();
    const out = new THREE.Vector3();
    const down = new THREE.Vector3();
    const side = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const y = 1 - ((i + 0.5) / count) * 1.82;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const a = i * GOLDEN + seed;
      out.set(Math.cos(a) * r, y, Math.sin(a) * r).normalize();
      // down over the ball from its top, turned a little either way
      down.set(0, -1, 0).addScaledVector(out, y).normalize();
      if (down.lengthSq() < 0.01) down.set(Math.cos(a), 0, Math.sin(a));
      down.applyAxisAngle(out, (hash(i, seed) - 0.5) * 1.5);
      side.crossVectors(out, down).normalize();
      const l = long * (0.75 + 0.5 * hash(i, seed + 1));
      const w = wide * (0.8 + 0.4 * hash(i, seed + 2)) * 0.5;
      const lift = 0.16 + 0.16 * hash(i, seed + 3);
      const root = out
        .clone()
        .multiplyScalar(0.86)
        .addScaledVector(down, -l * 0.35);
      const mid = out
        .clone()
        .multiplyScalar(0.98)
        .addScaledVector(down, l * 0.12);
      const tip = out
        .clone()
        .multiplyScalar(0.93 + lift)
        .addScaledVector(down, l * 0.72);
      const left = mid.clone().addScaledVector(side, w).addScaledVector(out, -0.05);
      const right = mid.clone().addScaledVector(side, -w).addScaledVector(out, -0.05);
      // lit as the ball is, each leaf tipped a little its own way so neighbors catch the light differently
      const own = (hash(i, seed + 4) - 0.5) * 0.7;
      const base = out
        .clone()
        .addScaledVector(down, own)
        .addScaledVector(side, (hash(i, seed + 5) - 0.5) * 0.6);
      const nl = base.clone().addScaledVector(side, 0.45).normalize();
      const nr = base.clone().addScaledVector(side, -0.45).normalize();
      const nm = base.clone().normalize();
      const nt = base
        .clone()
        .addScaledVector(new THREE.Vector3(0, 1, 0), 0.35)
        .normalize();
      sheet.tri([root, left, mid], [nl, nl, nm]);
      sheet.tri([left, tip, mid], [nl, nt, nm]);
      sheet.tri([root, mid, right], [nr, nm, nr]);
      sheet.tri([mid, tip, right], [nm, nt, nr]);
    }
    const core = blob(0.9).toNonIndexed();
    const corners = core.getAttribute('position').count;
    core.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(corners * 2), 2));
    return must(mergeGeometries([core, sheet.shape()], false), 'a ball of leaves');
  });

/** How a blade grows: how long and wide it is, how far it leans at its foot and bends over by its tip, in radians. */
interface Blade {
  long: number;
  wide: number;
  lean: number;
  bend: number;
  /** How deeply it is folded down its middle, as a share of its width. */
  fold?: number;
  /** Where along it is widest, from 0 to 1. */
  belly?: number;
  /** How long a bare stalk it stands on, before the blade begins. */
  stalk?: number;
  steps?: number;
}

/** Add a blade growing from a point, heading `turn` round the upright. */
function growBlade(sheet: Sheet, from: THREE.Vector3, turn: number, b: Blade) {
  const { long, wide, lean, bend, fold = 0.25, belly = 0.45, stalk = 0, steps = 7 } = b;
  const dir = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn));
  const side = new THREE.Vector3(-Math.sin(turn), 0, Math.cos(turn));
  const rows: { mid: THREE.Vector3; l: THREE.Vector3; r: THREE.Vector3; n: THREE.Vector3 }[] = [];
  const at = from.clone();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = lean + bend * t;
    const along = dir.clone().multiplyScalar(Math.sin(angle)).setY(Math.cos(angle));
    const up = new THREE.Vector3().crossVectors(side, along).normalize();
    if (up.y < 0) up.negate();
    if (i) at.addScaledVector(along, long / steps);
    const s = t < stalk ? 0.12 : (t - stalk) / (1 - stalk);
    const half =
      t < stalk
        ? wide * 0.06
        : wide * 0.5 * Math.max(0.02, Math.sin(Math.PI * Math.min(1, s ** (0.7 / belly) * 0.97 + 0.03)));
    const crease = up.clone().multiplyScalar(half * fold);
    rows.push({
      mid: at.clone(),
      l: at.clone().addScaledVector(side, half).add(crease),
      r: at.clone().addScaledVector(side, -half).add(crease),
      n: up,
    });
  }
  for (let i = 0; i < steps; i++) {
    const a = must(rows[i], 'row');
    const c = must(rows[i + 1], 'row');
    /** Which way one half of the blade faces at a row, tipped by the fold. */
    const face = (row: { n: THREE.Vector3 }, s: number, flip: number) =>
      row.n
        .clone()
        .addScaledVector(side, -s * fold * 1.6)
        .normalize()
        .multiplyScalar(flip);
    for (const [e, s] of [
      ['l', 1],
      ['r', -1],
    ] as const) {
      const quad = [a.mid, a[e], c[e], c.mid];
      const n = [face(a, s, 1), face(a, s, 1), face(c, s, 1), face(c, s, 1)];
      const [q0, q1, q2, q3] = quad as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
      const [n0, n1, n2, n3] = n as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
      // both faces, each lit from above: a leaf lets light through, so its underside is never black
      sheet.tri([q0, q1, q2], [n0, n1, n2]);
      sheet.tri([q0, q2, q3], [n0, n2, n3]);
      sheet.tri([q0, q2, q1], [n0, n2, n1]);
      sheet.tri([q0, q3, q2], [n0, n3, n2]);
    }
  }
}

/** A tuft of upright blades, as a snake plant grows. */
export const swordTuft = () =>
  cached('sword-tuft', () => {
    const sheet = new Sheet();
    for (let i = 0; i < 13; i++) {
      const a = i * GOLDEN;
      const r = 0.03 + 0.1 * Math.sqrt(i / 13);
      growBlade(sheet, new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), a, {
        long: 0.78 - 0.3 * (i / 13) + 0.12 * hash(i, 3),
        wide: 0.11,
        lean: 0.05 + 0.24 * (i / 13),
        bend: 0.12,
        fold: 0.45,
        belly: 0.6,
        steps: 5,
      });
    }
    return sheet.shape();
  });

/** A spray of big broad leaves on long stalks. */
export const broadLeaves = () =>
  cached('broad-leaves', () => {
    const sheet = new Sheet();
    for (let i = 0; i < 12; i++) {
      const a = i * GOLDEN + 0.4;
      const high = 1 - i / 12;
      growBlade(sheet, new THREE.Vector3(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03), a, {
        long: 0.52 + 0.3 * high,
        wide: 0.3,
        lean: 0.24 + 0.55 * (1 - high),
        bend: 0.95 + 0.25 * hash(i, 8),
        fold: 0.2,
        belly: 0.5,
        stalk: 0.4,
        steps: 9,
      });
    }
    return sheet.shape();
  });

/** Arching fronds, each a row of leaflets either side of a stem: a palm in a pot, or, bigger, a palm tree's crown. */
export const fronds = (count: number, long: number, lean: number, droop: number, seed = 1) =>
  cached(`fronds|${count}|${long}|${lean}|${droop}|${seed}`, () => {
    const sheet = new Sheet();
    for (let f = 0; f < count; f++) {
      const a = (f / count) * Math.PI * 2 + (hash(f, seed) - 0.5) * 0.5;
      const tier = f % 2;
      const l = long * (0.85 + 0.3 * hash(f, seed + 1)) * (tier ? 0.82 : 1);
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const at = new THREE.Vector3();
      const steps = 11;
      growBlade(sheet, at.clone(), a, {
        long: l,
        wide: l * 0.045,
        lean: lean * (tier ? 0.6 : 1),
        bend: droop,
        steps: 6,
      });
      for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const angle = lean * (tier ? 0.6 : 1) + droop * t;
        at.addScaledVector(dir.clone().multiplyScalar(Math.sin(angle)).setY(Math.cos(angle)), l / steps);
        if (t < 0.12) continue;
        const leaflet = l * 0.36 * Math.sin(Math.PI * (0.18 + 0.78 * t));
        for (const s of [-1, 1])
          growBlade(sheet, at.clone(), a + s * (1.02 - 0.45 * t), {
            long: leaflet,
            wide: l * 0.075,
            lean: angle + 0.12,
            bend: 0.45,
            fold: 0.3,
            steps: 2,
          });
      }
    }
    return sheet.shape();
  });

/** A clump of grass blades, for beds and dunes. */
export const grassClump = (seed: number) =>
  cached(`grass-clump|${seed}`, () => {
    const sheet = new Sheet();
    for (let i = 0; i < 11; i++) {
      const a = i * GOLDEN + seed;
      const r = 0.12 * Math.sqrt(i / 11);
      growBlade(sheet, new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), a, {
        long: 0.28 + 0.2 * hash(i, seed),
        wide: 0.035,
        lean: 0.15 + 0.4 * (i / 11),
        bend: 0.8,
        fold: 0.3,
        steps: 2,
      });
    }
    return sheet.shape();
  });

/** One of a crown's clumps, without the triangles that lie wholly inside another clump and are never seen. */
function shown(ball: THREE.BufferGeometry, own: number, balls: readonly { c: THREE.Vector3; r: number }[]) {
  const [at, to] = [ball.getAttribute('position'), ball.getAttribute('normal')];
  const [kept, facing]: [number[], number[]] = [[], []];
  const p = new THREE.Vector3();
  for (let i = 0; i < at.count; i += 3) {
    const buried = balls.some(
      ({ c, r }, b) => b !== own && [0, 1, 2].every((k) => p.fromBufferAttribute(at, i + k).distanceTo(c) < r * 0.9),
    );
    if (buried) continue;
    for (let k = i; k < i + 3; k++) {
      kept.push(at.getX(k), at.getY(k), at.getZ(k));
      facing.push(to.getX(k), to.getY(k), to.getZ(k));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(kept, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(facing, 3));
  return g;
}

/**
 * A tree's crown of radius about 1: a cloud of rounded clumps, each covered in short leaves standing off it, so the
 * outline is broken and the light falls differently on every clump. The same for every crown of a seed.
 */
export const crownOf = (seed: number, clumps = 9, leaves = 15) =>
  cached(`crown|${seed}|${clumps}|${leaves}`, () => {
    const sheet = new Sheet();
    const balls = [{ c: new THREE.Vector3(0, -0.02, 0), r: 0.66 }];
    for (let i = 0; i < clumps; i++) {
      const y = 0.92 - ((i + 0.5) / clumps) * 1.6;
      const ring = Math.sqrt(1 - y * y);
      const a = i * GOLDEN + seed * 1.7;
      const c = new THREE.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring);
      balls.push({ c: c.multiplyScalar(0.54 + 0.1 * hash(i, seed)), r: 0.36 + 0.13 * hash(i, seed + 1) });
    }
    const cores: THREE.BufferGeometry[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    balls.forEach(({ c, r }, b) => {
      const core = shown(blob(1).clone().scale(r, r, r).translate(c.x, c.y, c.z).toNonIndexed(), b, balls);
      const corners = core.getAttribute('position').count;
      core.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(corners * 2), 2));
      cores.push(core);
      for (let i = 0; i < leaves; i++) {
        const y = 1 - ((i + 0.5) / leaves) * 1.7;
        const ring = Math.sqrt(Math.max(0, 1 - y * y));
        const a = i * GOLDEN + b * 2.1 + seed;
        const out = new THREE.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring);
        const root = c.clone().addScaledVector(out, r * 0.93);
        // a leaf buried in the next clump is never seen
        if (balls.some((o, j) => j !== b && root.distanceTo(o.c) < o.r * 0.98)) continue;
        const along = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
        const down = new THREE.Vector3(0, -1, 0).addScaledVector(out, y);
        if (down.lengthSq() < 0.02) down.copy(along).cross(out);
        down.normalize().applyAxisAngle(out, (hash(i, b + seed) - 0.5) * 2);
        const side = new THREE.Vector3().crossVectors(out, down).normalize();
        const long = 0.24 + 0.1 * hash(i, b + 7);
        const wide = 0.085 + 0.03 * hash(i, b + 9);
        const mid = root
          .clone()
          .addScaledVector(down, long * 0.45)
          .addScaledVector(out, long * 0.3);
        const tip = root
          .clone()
          .addScaledVector(down, long)
          .addScaledVector(out, long * 0.34);
        const n = out
          .clone()
          .addScaledVector(up, 0.25)
          .addScaledVector(side, (hash(i, b + 3) - 0.5) * 0.9)
          .normalize();
        const left = mid.clone().addScaledVector(side, wide);
        const right = mid.clone().addScaledVector(side, -wide);
        const nl = n.clone().addScaledVector(side, 0.4).normalize();
        const nr = n.clone().addScaledVector(side, -0.4).normalize();
        sheet.tri([root, left, tip], [nl, nl, n]);
        sheet.tri([root, tip, right], [nr, n, nr]);
      }
    });
    return must(mergeGeometries([...cores, sheet.shape()], false), 'a crown of leaves');
  });
