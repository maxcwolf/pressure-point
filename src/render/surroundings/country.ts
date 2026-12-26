// The country round a center on a lawn, drawn Full: behind Willow Lane, a village on a creek, with stone bridges,
// weeping willows, ducks and smoke from the chimneys; and behind the orchard, a farm, with a red barn and its silo, a
// windmill turning, a tractor, haystacks, rows of pumpkins and cabbages, and sheep at grass. All of it stands behind the
// lot, off every plot of land the building can grow into, and none of it does anything in the game.

import * as THREE from 'three';

import { owned } from '../disposal';
import { blob, cached, CREAM, cyl, DARK, mat, put, sph, torus, WHITE, WOOD, WOOD_DARK } from '../models/parts';
import { hash } from '../shared';
import { bake, joint } from './bake';
import { grassClump, leafBall } from './foliage';
import { copies, type Copy, moves, WATER_TIME } from './instances';
import { BLOSSOM, GREENS, LONG_GRASS, PUMPKIN, WEEPING, WEEPING_SHADE } from './seasons';
import { capsule, rbox } from './shapes';

type G = THREE.Group;

/** Where the creek runs, from its middle: how far behind the lot, how wide, and how it winds. */
const CREEK = { z: -4.4, wide: 2.5 } as const;
/** How far behind the lot the middle of the creek is, so far along it. */
const creekAt = (x: number) => CREEK.z + Math.sin(x * 0.17 + 0.6) * 0.75 + Math.sin(x * 0.41) * 0.22;

/** A three-sided block: the end wall under a pitched roof, so wide, high and deep, its middle at the origin. */
const gable = (w: number, h: number, d: number) =>
  cached(`gable|${w}|${h}|${d}`, () => {
    const shape = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
    return new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
  });

/** A pitched roof of overlapping courses, its ridge along x, standing on walls so high; `rise` is how high it goes. */
function roof(g: G, w: number, d: number, y: number, rise: number, color: number, rows = 7) {
  const over = 0.3;
  const half = d / 2 + over;
  const slope = Math.atan2(rise, d / 2);
  const long = half / Math.cos(slope);
  const shades = [0, 0.05, -0.05].map((by) => mat(new THREE.Color(color).offsetHSL(0, 0, by * 0.5).getHex(), 0.85));
  for (const s of [-1, 1])
    for (let r = 0; r < rows; r++) {
      const along = ((r + 0.5) / rows) * long;
      const course = put(
        g,
        rbox(w + over * 2, 0.085, (long / rows) * 1.35, 0.025),
        shades[(r * 2 + (s > 0 ? 1 : 0)) % 3] ?? mat(color),
        0,
        y + rise + 0.07 - along * Math.sin(slope),
        s * along * Math.cos(slope),
      );
      course.rotation.x = s * (slope + 0.06);
    }
  put(g, capsule(0.075, w + over * 2 - 0.1), shades[2] ?? mat(color), 0, y + rise + 0.09, 0).rotation.z = Math.PI / 2;
}

/** A window in a wall facing +z: a frame, lit panes, shutters, and a box of flowers under it. */
function window_(g: G, x: number, y: number, z: number, lit: boolean, shutter: number, flowers: boolean) {
  put(g, rbox(0.52, 0.6, 0.06, 0.02), mat(WHITE, 0.5), x, y, z);
  const pane = lit ? mat(0xffd58a, 0.4, 0.75) : mat(0x6f95a8, 0.12);
  for (const dx of [-0.115, 0.115])
    for (const dy of [-0.135, 0.135]) put(g, rbox(0.19, 0.23, 0.03, 0.006), pane, x + dx, y + dy, z + 0.022);
  for (const s of [-1, 1]) put(g, rbox(0.17, 0.62, 0.045, 0.015), mat(shutter, 0.6), x + s * 0.36, y, z);
  if (!flowers) return;
  put(g, rbox(0.56, 0.12, 0.15, 0.03), mat(WOOD, 0.6), x, y - 0.38, z + 0.08);
  for (let i = 0; i < 6; i++)
    put(
      g,
      sph(0.055, 8),
      mat([0xe8607a, 0xffd36b, 0x5d9e4c][i % 3] ?? CREAM, 0.7),
      x - 0.22 + i * 0.088,
      y - 0.3 + (i % 2) * 0.02,
      z + 0.09,
    );
}

/** How each cottage is painted: its walls, its roof, and its shutters and door. */
const COTTAGES = [
  { wall: 0xf4e8d0, roof: 0xa5523d, trim: 0x2f7f86 },
  { wall: 0xd9b48c, roof: 0x5d6b7a, trim: 0x8f3f3a },
  { wall: 0xf7f2e6, roof: 0x7a5138, trim: 0x4b7a4a },
  { wall: 0xe8c5b4, roof: 0x69584f, trim: 0x33506e },
] as const;

/** What smoke is drawn in. */
const SMOKE = new THREE.MeshStandardMaterial({
  color: 0xf3efe8,
  roughness: 1,
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
});

/** Smoke from every chimney, in one draw: puffs that rise, swell and drift off downwind, one after another. */
function smoke(chimneys: readonly { at: THREE.Vector3; seed: number }[]): THREE.InstancedMesh {
  const n = 7;
  const list = chimneys.flatMap((c) => Array.from({ length: n }, (_, i) => ({ ...c, i })));
  const puffs = copies(
    sph(0.16, 8),
    SMOKE,
    list.map(({ at }) => ({ x: at.x, y: at.y, z: at.z })),
    false,
  );
  puffs.receiveShadow = false;
  puffs.frustumCulled = false;
  const place = new THREE.Matrix4();
  moves(puffs, (_, t) => {
    list.forEach(({ at, seed, i }, k) => {
      const u = (t * 0.14 + i / n + seed * 0.37) % 1;
      const size = (0.45 + u * 1.7) * Math.min(1, u * 8) * Math.min(1, (1 - u) * 3);
      place
        .makeScale(size, size, size)
        .setPosition(
          at.x + u * u * 1.5 + Math.sin(t * 0.7 + i) * 0.08 * u,
          at.y + u * 2.1,
          at.z + Math.cos(t * 0.5 + i * 2) * 0.1 * u,
        );
      puffs.setMatrixAt(k, place);
    });
    puffs.instanceMatrix.needsUpdate = true;
  });
  return puffs;
}

/**
 * A cottage facing +z: plastered walls on a stone foot, a tiled roof, a porch over the door, and a chimney; and where
 * its smoke comes from, once it is stood where it goes.
 */
function cottage(seed: number): { home: THREE.Group; chimney: () => { at: THREE.Vector3; seed: number } } {
  const g = new THREE.Group();
  const look = COTTAGES[seed % COTTAGES.length] ?? COTTAGES[0];
  const [w, d, h, rise] = [3.5 + (seed % 3) * 0.45, 2.9, 1.75, 1.45];
  const wall = mat(look.wall, 0.85);
  put(g, rbox(w + 0.12, 0.3, d + 0.12, 0.05), mat(0x9d968b, 0.95), 0, 0.15, 0);
  put(g, rbox(w, h, d, 0.03), wall, 0, h / 2 + 0.1, 0);
  for (const s of [-1, 1]) {
    const end = put(g, gable(d - 0.04, rise, 0.06), wall, s * (w / 2 - 0.05), h + 0.08, 0);
    end.rotation.y = Math.PI / 2;
    for (const z of [-1, 1])
      put(g, rbox(0.1, h, 0.1, 0.02), mat(WOOD_DARK, 0.7), s * (w / 2), h / 2 + 0.12, (z * d) / 2);
  }
  roof(g, w, d, h + 0.06, rise, look.roof);
  const door = seed % 2 ? -0.9 : 0.75;
  put(g, rbox(0.72, 1.18, 0.08, 0.03), mat(WHITE, 0.5), door, 0.72, d / 2);
  put(g, rbox(0.58, 1.08, 0.09, 0.025), mat(look.trim, 0.45), door, 0.68, d / 2 + 0.015);
  put(g, sph(0.03, 10), mat(0xd9a441, 0.25), door + 0.2, 0.66, d / 2 + 0.075);
  put(g, rbox(0.85, 0.12, 0.45, 0.03), mat(0x9d968b, 0.95), door, 0.06, d / 2 + 0.24);
  const porch = put(g, rbox(1.05, 0.07, 0.6, 0.025), mat(look.roof, 0.85), door, 1.46, d / 2 + 0.24);
  porch.rotation.x = 0.32;
  for (const s of [-1, 1]) put(g, cyl(0.03, 0.03, 1.32, 8), mat(WHITE, 0.6), door + s * 0.44, 0.74, d / 2 + 0.44);
  for (const x of [door - 1.25, door + 1.25])
    if (Math.abs(x) < w / 2 - 0.45)
      window_(g, x, 1.08, d / 2 + 0.01, hash(seed, Math.round(x * 3)) < 0.6, look.trim, true);
  const cx = seed % 2 ? w / 2 - 0.65 : -w / 2 + 0.65;
  put(g, rbox(0.46, 1.25, 0.46, 0.03), mat(0xa8644c, 0.9), cx, h + rise - 0.05, -0.3);
  put(g, rbox(0.56, 0.12, 0.56, 0.03), mat(0x9d968b, 0.9), cx, h + rise + 0.6, -0.3);
  put(g, cyl(0.1, 0.12, 0.2, 12), mat(0xc4764f, 0.8), cx, h + rise + 0.75, -0.3);
  // a garden before it: a picket fence with a gap for the gate, a path of flags, and beds of flowers
  const white = mat(WHITE, 0.6);
  for (let x = -w / 2 - 0.3; x <= w / 2 + 0.3; x += 0.2) {
    if (Math.abs(x - door) < 0.42) continue;
    put(g, rbox(0.085, 0.46, 0.03, 0.012), white, x, 0.25, d / 2 + 1.7).castShadow = false;
  }
  for (const [a, b] of [
    [-w / 2 - 0.35, door - 0.42],
    [door + 0.42, w / 2 + 0.35],
  ] as const)
    for (const y of [0.15, 0.34]) if (b > a) put(g, rbox(b - a, 0.04, 0.03, 0.01), white, (a + b) / 2, y, d / 2 + 1.67);
  for (let i = 0; i < 4; i++)
    put(g, cyl(0.2, 0.2, 0.03, 9), mat(0xbab2a4, 0.95), door + (i % 2 ? 0.05 : -0.05), 0.0, d / 2 + 0.6 + i * 0.36);
  for (let i = 0; i < 12; i++) {
    const x = -w / 2 + 0.1 + (i * (w - 0.2)) / 11;
    if (Math.abs(x - door) < 0.5) continue;
    const z = d / 2 + 0.24 + hash(i, seed) * 0.3;
    put(g, leafBall(2 + (i % 3), 26, 0.9, 0.5), mat(0x4f8f46, 0.75), x, 0.16, z).scale.setScalar(0.17);
    put(g, sph(0.05, 8), mat([0xf08fa6, 0xffd36b, 0xf6f1ff, 0xd9584a][i % 4] ?? CREAM, 0.7), x, 0.35, z + 0.05);
  }
  /** Where the smoke comes from, in the scenery's own space. */
  const chimney = () => {
    g.updateMatrix();
    return { at: new THREE.Vector3(cx, h + rise + 0.9, -0.3).applyMatrix4(g.matrix), seed };
  };
  return { home: g, chimney };
}

const CREEK_COLOR = /* glsl */ `
  float creekT = waterTime;
  vec3 creekP = ( ( vec4( -vViewPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
  vec2 flow = vec2( creekP.x * 0.9 - creekT * 0.85, creekP.z * 2.6 );
  float ripple = creekNoise( flow ) * 0.6 + creekNoise( flow * 2.3 + vec2( -creekT * 0.7, 3.0 ) ) * 0.4;
  float ahead = creekNoise( flow + vec2( 0.16, 0.0 ) ) * 0.6 + creekNoise( flow * 2.3 + vec2( 0.37 - creekT * 0.7, 3.0 ) ) * 0.4;
  float bank = abs( vColor.r * 2.0 - 1.0 );
  vec3 brook = mix( vec3( 0.03, 0.25, 0.27 ), vec3( 0.16, 0.44, 0.38 ), smoothstep( 0.3, 0.95, bank ) );
  float lace = smoothstep( 0.62, 0.8, ripple ) * smoothstep( 0.35, 0.95, bank ) + smoothstep( 0.78, 0.86, ripple ) * 0.5;
  diffuseColor.rgb = mix( brook * ( 0.8 + ripple * 0.45 ), vec3( 0.88, 0.95, 0.94 ), clamp( lace, 0.0, 0.85 ) );
  vec3 creekUp = normalize( vec3( ( ripple - ahead ) * 0.55, 1.0, ( ripple - 0.5 ) * 0.12 ) );
`;

const CREEK_PARS = /* glsl */ `
uniform float waterTime;
float creekHash( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float creekNoise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p ); f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
  return mix( mix( creekHash( i ), creekHash( i + vec2( 1, 0 ) ), f.x ), mix( creekHash( i + vec2( 0, 1 ) ), creekHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}
`;

/** The creek's material, made once: water that runs, with ripples broken white along the banks. */
let creekMaterial: THREE.MeshStandardMaterial | null = null;

/** The creek's water, made the first time it is asked for. */
function creekWater() {
  if (creekMaterial) return creekMaterial;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.34, vertexColors: true });
  /** The water is worked out where a plain material reads its color. */
  m.onBeforeCompile = (shader) => {
    shader.uniforms.waterTime = WATER_TIME;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${CREEK_PARS}\nvoid main() {`)
      .replace('#include <color_fragment>', CREEK_COLOR)
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = normalize( ( viewMatrix * vec4( creekUp, 0.0 ) ).xyz );',
      );
  };
  /** The creek is a program of its own. */
  m.customProgramCacheKey = () => 'creek';
  creekMaterial = m;
  return m;
}

/** A ribbon lying along the creek, so wide and so high, darker or lighter from bank to bank for the water to read. */
function ribbon(x0: number, x1: number, wide: number, y: number): THREE.BufferGeometry {
  const [at, up, across, faces]: [number[], number[], number[], number[]] = [[], [], [], []];
  const n = Math.round((x1 - x0) / 0.8);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    for (let j = 0; j <= 4; j++) {
      const v = j / 4;
      at.push(x, y, creekAt(x) + (v - 0.5) * wide * (1 + 0.14 * Math.sin(x * 0.9 + v * 3)));
      up.push(0, 1, 0);
      across.push(v, v, v);
      if (i < n && j < 4) {
        const a = i * 5 + j;
        faces.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(across, 3));
  geo.setIndex(faces);
  return geo;
}

/** The creek between two places along it: water, muddy banks, stones, reeds and lilies. */
function creek(x0: number, x1: number): THREE.Group {
  const g = new THREE.Group();
  const mud = new THREE.Mesh(owned(ribbon(x0, x1, CREEK.wide + 0.75, -0.024)), mat(0x6e5a3c, 0.95));
  const water = new THREE.Mesh(owned(ribbon(x0, x1, CREEK.wide, -0.012)), creekWater());
  mud.receiveShadow = water.receiveShadow = true;
  g.add(mud, water);
  const stones: Copy[] = [];
  const reeds: Copy[] = [];
  const heads: Copy[] = [];
  const pads: Copy[] = [];
  for (let i = 0; i < (x1 - x0) * 2.4; i++) {
    const [a, b, c] = [hash(i, 11), hash(i, 12), hash(i, 13)];
    const x = x0 + a * (x1 - x0);
    const s = b < 0.5 ? -1 : 1;
    const z = creekAt(x) + s * (CREEK.wide / 2 + 0.12 + c * 0.3);
    const size = 0.13 + hash(i, 14) * 0.17;
    stones.push({
      x,
      y: size * 0.2,
      z,
      sx: size * 1.25,
      sy: size * 0.7,
      sz: size,
      ry: c * 6,
      color: [0xa9a298, 0x8f8981, 0xbfb6a6][i % 3] ?? CREAM,
    });
    if (i % 3 === 0)
      for (let k = 0; k < 4; k++) {
        const [rx, rz] = [x + 0.4 + hash(i, k) * 0.5, z - s * 0.1 + hash(k, i) * 0.25];
        const h = 0.55 + hash(i + k, 5) * 0.45;
        reeds.push({ x: rx, y: h / 2, z: rz, sx: 1, sy: h, sz: 1, rz: (hash(i, k + 7) - 0.5) * 0.3 });
        if (k < 2) heads.push({ x: rx, y: h, z: rz });
      }
    if (i % 5 === 0) pads.push({ x, y: 0.004, z: creekAt(x) + s * 0.7, sx: 0.7 + c * 0.7, sy: 1, ry: a * 40 });
  }
  g.add(copies(sph(1, 7), mat(WHITE, 0.95), stones), copies(cyl(0.004, 0.018, 1, 5), mat(0x6d9a4a, 0.8), reeds));
  g.add(
    copies(capsule(0.028, 0.12), mat(0x6f4a2c, 0.9), heads, false),
    copies(cyl(0.17, 0.17, 0.012, 14), mat(0x4f9a52, 0.6), pads, false),
  );
  return g;
}

/** A humpbacked stone bridge over the creek, running along z. */
function bridge(x: number): THREE.Group {
  const g = new THREE.Group();
  const stone = [mat(0xb9ae9d, 0.92), mat(0xa79c8b, 0.92), mat(0xc7bdab, 0.92)];
  const n = 13;
  const half = CREEK.wide / 2 + 0.95;
  /** How high the bridge is so far along it, from -1 to 1. */
  const rise = (u: number) => 0.52 * Math.cos((u * Math.PI) / 2) ** 0.8 + 0.03;
  for (let i = 0; i < n; i++) {
    const u = -1 + (2 * (i + 0.5)) / n;
    const y = rise(u);
    const tilt = Math.atan2(rise(u - 0.06) - rise(u + 0.06), 0.12 * half);
    const m = stone[i % 3] ?? mat(CREAM);
    put(g, rbox(1.5, 0.15, (2 * half) / n + 0.03, 0.03), m, 0, y, u * half).rotation.x = tilt;
    for (const s of [-1, 1]) {
      put(g, rbox(0.17, 0.42, (2 * half) / n + 0.02, 0.035), stone[(i + 1) % 3] ?? m, s * 0.76, y + 0.2, u * half);
      put(g, rbox(0.23, 0.07, (2 * half) / n + 0.03, 0.025), stone[2] ?? m, s * 0.76, y + 0.44, u * half).rotation.x =
        tilt;
    }
  }
  // the arch under it, its stones set round
  for (const s of [-1, 1])
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI;
      const wedge = put(
        g,
        rbox(0.1, 0.2, 0.28, 0.025),
        stone[i % 3] ?? mat(CREAM),
        s * 0.8,
        Math.sin(a) * 0.4 + 0.02,
        Math.cos(a) * 1.02,
      );
      wedge.rotation.x = -a + Math.PI / 2;
    }
  g.position.set(x, 0, creekAt(x));
  return g;
}

/** One of a willow's hanging strands: a stem thinning to its tip, with narrow leaves in pairs down it, a meter long. */
const strand = () =>
  cached('willow-strand', () => {
    const at: number[] = [];
    const up: number[] = [];
    const leaves = 11;
    for (let i = 0; i < leaves; i++) {
      const y = -(i + 0.3) / leaves;
      const size = 0.155 * (1 - 0.45 * (i / leaves));
      for (let k = 0; k < 2; k++) {
        const a = i * 2.4 + k * Math.PI;
        const [dx, dz] = [Math.cos(a), Math.sin(a)];
        const [px, pz] = [-dz * 0.042, dx * 0.042];
        // a leaf in one triangle, its broad end by the stem, tucked under the leaf above
        at.push(
          dx * size * 0.12 + px,
          y - size * 0.1,
          dz * size * 0.12 + pz,
          dx * size * 0.5,
          y - size * 1.25,
          dz * size * 0.5,
          dx * size * 0.12 - px,
          y - size * 0.1,
          dz * size * 0.12 - pz,
        );
        for (let v = 0; v < 3; v++) up.push(dx * 0.7, 0.55, dz * 0.7);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3));
    return geo;
  });

/** How many strands hang from a willow. */
const STRANDS = 260;

/** Weeping willows: leaning trunks that fork, and curtains of leaves hung from a dome down to the grass and the water. */
function willows(spots: readonly { x: number; z: number; size: number; seed: number }[]): THREE.Group {
  const g = new THREE.Group();
  const strands: Copy[] = [];
  const domes: Copy[] = [];
  const greens = [0x9bbf52, 0x86ad48, 0xb3cc62, 0x769d42];
  for (const { x, z, size, seed } of spots) {
    const bark = mat(0x6f5640, 0.95);
    const lean = (hash(seed, 1) - 0.5) * 0.24;
    const trunk = put(g, cyl(0.17 * size, 0.29 * size, 1.7 * size, 11), bark, x, 0.82 * size, z);
    trunk.rotation.z = lean;
    const [tx, ty] = [x - lean * 1.6 * size, 1.65 * size];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seed;
      const limb = put(
        g,
        cyl(0.045 * size, 0.11 * size, 1.25 * size, 7),
        bark,
        tx + Math.cos(a) * 0.4 * size,
        ty + 0.42 * size,
        z + Math.sin(a) * 0.4 * size,
      );
      limb.rotation.set(Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75);
    }
    // what is behind the leaves: a dome in their shade, which casts the tree's shadow for them
    domes.push({ x: tx, y: ty + 0.2 * size, z, sx: 1.32 * size, sy: 0.9 * size, color: 0x86a444 });
    for (let i = 0; i < STRANDS; i++) {
      // spread evenly over a dome, the outer ones hanging longest
      const r = Math.sqrt((i + 0.5) / STRANDS);
      const a = i * 2.39996 + seed;
      const reach = r * 1.75 * size * (0.9 + hash(i, seed) * 0.2);
      const y = ty + (1.35 - r * r * 0.95) * size;
      const long = Math.min(y - 0.12, (0.55 + r * 1.35) * size * (0.8 + hash(i, seed + 3) * 0.4));
      strands.push({
        x: tx + Math.cos(a) * reach,
        y,
        z: z + Math.sin(a) * reach,
        sx: 1.5 * size,
        sy: long,
        sz: 1.5 * size,
        ry: a * 3,
        rx: Math.sin(a) * 0.1 * r,
        rz: -Math.cos(a) * -0.1 * r,
        color: greens[(i + seed) % 4] ?? 0x9bbf52,
      });
    }
  }
  g.add(copies(strand(), WEEPING, strands, false), copies(blob(1), WEEPING_SHADE, domes));
  return g;
}

/** A family of ducks paddling up and down the creek between two places, bobbing, the ducklings in a line behind. */
function ducks(x0: number, x1: number, drake: boolean, from: number): THREE.Group {
  const g = new THREE.Group();
  const line: { root: THREE.Group; back: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const root = new THREE.Group();
    const small = i > 0;
    const body = mat(small ? 0xf2cf5b : drake ? 0xb9b2a6 : 0xf6f1e4, 0.85);
    put(root, sph(0.15, 14), body, 0, 0.06, 0).scale.set(0.8, 0.62, 1.25);
    put(root, sph(0.07, 10), body, 0, 0.11, -0.17).scale.set(0.7, 0.6, 1.1);
    for (const s of [-1, 1]) put(root, sph(0.1, 10), body, s * 0.095, 0.08, -0.02).scale.set(0.35, 0.6, 1.2);
    put(root, capsule(0.043, 0.1), mat(drake && !small ? 0xf4f0e6 : small ? 0xf2cf5b : 0xf6f1e4, 0.8), 0, 0.17, 0.13);
    put(root, sph(0.075, 14), mat(small ? 0xf6d96e : drake ? 0x2f7a55 : 0xf6f1e4, 0.5), 0, 0.27, 0.15);
    put(root, rbox(0.07, 0.022, 0.09, 0.01), mat(0xf0963a, 0.5), 0, 0.255, 0.24);
    for (const s of [-1, 1]) put(root, sph(0.012, 6), mat(0x16181c, 0.2), s * 0.05, 0.29, 0.2);
    root.scale.setScalar(small ? 0.62 : 1.15);
    g.add(root);
    line.push({ root, back: i === 0 ? 0 : 0.18 + i * 0.27 });
  }
  const long = x1 - x0;
  moves(g, (t, air) => {
    for (const { root, back } of line) {
      // there and back, turning at each end
      const gone = (((t * 0.32 + from - back) % (2 * long)) + 2 * long) % (2 * long);
      const way = gone < long ? 1 : -1;
      const x = way > 0 ? x0 + gone : x1 - (gone - long);
      const z = creekAt(x) + 0.35 * way;
      const slope = (creekAt(x + 0.1) - creekAt(x - 0.1)) / 0.2;
      root.position.set(x, -0.005 + Math.sin(air * 3.1 + back * 9) * 0.008, z);
      const to = Math.atan2(way, slope * way);
      const turn = Math.atan2(Math.sin(to - root.rotation.y), Math.cos(to - root.rotation.y));
      root.rotation.y += turn * 0.06;
      root.rotation.z = Math.sin(t * 5.2 + back * 7) * 0.05;
    }
  });
  return g;
}

/** Tall grass and wildflowers in drifts over the ground between two depths, wherever it is not kept clear. */
function meadow(x0: number, x1: number, z0: number, z1: number, clear: (x: number, z: number) => boolean): THREE.Group {
  const g = new THREE.Group();
  const [blades, blooms]: [Copy[], Copy[]] = [[], []];
  for (let i = 0; i < 900; i++) {
    const [x, z] = [x0 + hash(i, 21) * (x1 - x0), z0 + hash(i, 22) * (z1 - z0)];
    const drift = Math.sin(x * 0.33 + z * 0.21) + Math.sin(z * 0.52 - x * 0.14);
    if (drift < 0.05 || clear(x, z)) continue;
    const size = 0.7 + hash(i, 23) * 0.6;
    blades.push({ x, z, sx: size, ry: i, color: [0x6fae4e, 0x82bb58, 0x5f9d47][i % 3] ?? CREAM });
    if (i % 2 === 0)
      for (let k = 0; k < 3; k++)
        blooms.push({
          x: x + (hash(i, k + 30) - 0.5) * 0.5,
          y: 0.2 + hash(k, i) * 0.14,
          z: z + (hash(i, k + 40) - 0.5) * 0.5,
          sy: 0.6,
          color: [0xffffff, 0xf7c948, 0xe8607a, 0x9f86dc][Math.floor(drift * 3 + i) % 4] ?? WHITE,
        });
  }
  g.add(copies(grassClump(3), LONG_GRASS, blades, false), copies(sph(0.05, 5), BLOSSOM, blooms, false));
  return g;
}

/** Where the village's bridges cross, and its cottages stand. */
function villagePlan(width: number) {
  const homes: { x: number; z: number; turn: number }[] = [];
  for (let i = 0, x = -15; x < width + 14; i++, x += 6.1)
    homes.push({ x: x + hash(i, 51) * 0.9, z: CREEK.z - 8.6 - hash(i, 52) * 1.1, turn: (hash(i, 53) - 0.5) * 0.3 });
  return { bridges: [width * 0.3, width * 0.86], homes };
}

/** Whether a spot is in the village's water, on a lane or in a cottage or its garden, where no grass grows. */
export function inVillage(width: number): (x: number, z: number) => boolean {
  const { bridges, homes } = villagePlan(width);
  return (x, z) =>
    Math.abs(z - creekAt(x)) < 1.8 ||
    Math.abs(z - (CREEK.z - 4.6)) < 0.9 ||
    (z < -0.5 && z > CREEK.z - 5.5 && bridges.some((b) => Math.abs(b - x) < 1)) ||
    homes.some((h) => Math.abs(h.x - x) < 2.7 && Math.abs(h.z - z) < 3.4);
}

/** The village behind Willow Lane, and behind the park: a creek, its bridges and willows, and cottages up a lane. */
export function buildVillage(width: number): THREE.Group {
  const g = new THREE.Group();
  g.name = 'village';
  const { bridges, homes } = villagePlan(width);
  g.add(creek(-26, width + 26));
  const lane = mat(0xcbb48a, 0.95);
  for (const x of bridges) {
    g.add(bridge(x));
    for (const [z0, z1] of [
      [creekAt(x) - 5.2, creekAt(x) - 2],
      [creekAt(x) + 2, creekAt(x) + 3.4],
    ] as const)
      put(g, rbox(1.35, 0.02, z1 - z0, 0.008), lane, x, -0.022, (z0 + z1) / 2).receiveShadow = true;
  }
  put(g, rbox(width + 44, 0.02, 1.35, 0.008), lane, width / 2, -0.021, CREEK.z - 4.6);
  const chimneys = homes.map(({ x, z, turn }, i) => {
    const { home, chimney } = cottage(i);
    home.position.set(x, 0, z);
    home.rotation.y = turn;
    g.add(home);
    return chimney();
  });
  g.add(smoke(chimneys));
  const spots = [];
  for (let i = 0, x = -14; x < width + 14; i++, x += 6.9) {
    const at = x + hash(i, 61) * 2;
    if (bridges.some((b) => Math.abs(b - at) < 2.4)) continue;
    const far = i % 3 !== 1;
    spots.push({ x: at, z: creekAt(at) + (far ? -2.7 : 2.4), size: 0.92 + hash(i, 62) * 0.3, seed: i + 3 });
  }
  g.add(willows(spots), ducks(width * 0.36, width * 0.74, false, 0), ducks(width * 0.02, width * 0.24, true, 3));
  g.add(meadow(-20, width + 20, CREEK.z - 17, -1.2, inVillage(width)));
  return bake(g);
}

/** The barn: red boards under a roof with two pitches, white crossed doors, a hayloft, and hay in the doorway. */
function barn(g: G) {
  const red = mat(0xa83a2e, 0.8);
  const white = mat(0xf6f0e2, 0.6);
  const [w, d, h] = [5.2, 6.4, 2.5];
  put(g, rbox(w + 0.16, 0.36, d + 0.16, 0.05), mat(0x9d968b, 0.95), 0, 0.18, 0);
  put(g, rbox(w, h, d, 0.03), red, 0, h / 2 + 0.15, 0);
  // the end walls under the roof's two pitches
  const end = cached('barn-end', () => {
    const shape = new THREE.Shape(
      [
        [-w / 2, 0],
        [w / 2, 0],
        [w / 2 - 0.75, 1.25],
        [0, 2.1],
        [-w / 2 + 0.75, 1.25],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    );
    return new THREE.ExtrudeGeometry(shape, { depth: d - 0.02, bevelEnabled: false }).translate(0, 0, -(d - 0.02) / 2);
  });
  put(g, end, red, 0, h + 0.14, 0);
  for (let i = 0; i < 17; i++)
    for (const s of [-1, 1])
      put(
        g,
        rbox(0.03, h, 0.02, 0.008),
        mat(0x8d2f26, 0.85),
        -w / 2 + 0.2 + i * 0.3,
        h / 2 + 0.18,
        s * (d / 2 + 0.004),
      ).castShadow = false;
  const slate = [mat(0x56606b, 0.85), mat(0x4b555f, 0.85)];
  for (const s of [-1, 1])
    for (const [x0, y0, x1, y1] of [
      [w / 2 + 0.24, -0.38, w / 2 - 0.75, 1.27],
      [w / 2 - 0.72, 1.25, -0.02, 2.14],
    ] as const) {
      const long = Math.hypot(x1 - x0, y1 - y0);
      const tilt = Math.atan2(y1 - y0, x0 - x1);
      for (let r = 0; r < 5; r++) {
        const u = (r + 0.5) / 5;
        put(
          g,
          rbox((long / 5) * 1.3, 0.08, d + 0.6, 0.02),
          slate[r % 2] ?? white,
          s * (x0 + (x1 - x0) * u),
          h + 0.2 + y0 + (y1 - y0) * u,
          0,
        ).rotation.z = -s * (tilt - 0.05);
      }
    }
  // the great doors, one of them standing open
  const front = d / 2 + 0.03;
  put(g, rbox(2.3, 2.05, 0.04, 0.01), mat(0x2b1d17, 0.95), 0, 1.15, front);
  /** A door leaf with its frame and cross. */
  const leaf = () => {
    const o = new THREE.Group();
    put(o, rbox(1.12, 2.0, 0.06, 0.015), red, 0.56, 0, 0);
    for (const y of [-0.94, 0, 0.94]) put(o, rbox(1.12, 0.12, 0.09, 0.02), white, 0.56, y, 0);
    for (const x of [0.06, 1.06]) put(o, rbox(0.12, 2.0, 0.09, 0.02), white, x, 0, 0);
    for (const y of [-0.47, 0.47])
      for (const s of [-1, 1]) put(o, rbox(1.28, 0.09, 0.075, 0.02), white, 0.56, y, 0).rotation.z = s * 0.72;
    return o;
  };
  const shut = leaf();
  shut.position.set(-1.14, 1.16, front + 0.05);
  const open = leaf();
  open.position.set(1.14, 1.16, front + 0.05);
  open.rotation.y = Math.PI + 1.95;
  g.add(shut, open);
  put(g, rbox(1.1, 1.0, 0.06, 0.02), white, 0, 3.35, front);
  put(g, rbox(0.9, 0.82, 0.07, 0.02), mat(0x3a2419, 0.9), 0, 3.34, front);
  put(g, rbox(0.8, 0.4, 0.2, 0.09), mat(0xe2bd5c, 0.95), 0, 3.1, front);
  put(g, rbox(0.12, 0.12, 0.7, 0.03), mat(WOOD_DARK, 0.7), 0, 4.15, front + 0.2);
  // a cupola with a weathercock
  put(g, rbox(0.8, 0.7, 0.8, 0.03), white, 0, h + 2.5, 0);
  put(g, cyl(0.03, 0.72, 0.5, 4), slate[0] ?? white, 0, h + 3.1, 0).rotation.y = Math.PI / 4;
  put(g, cyl(0.015, 0.015, 0.7, 6), mat(DARK, 0.5), 0, h + 3.6, 0);
}

/** A corrugated silo with a domed cap and a ladder. */
function silo(g: G, x: number, z: number) {
  const steel = mat(0xb9c0c6, 0.4);
  put(g, cyl(1.05, 1.05, 4.6, 30), steel, x, 2.3, z);
  for (let i = 0; i < 15; i++)
    put(g, torus(1.055, 0.03), mat(0xa2aab1, 0.45), x, 0.2 + i * 0.31, z).rotation.x = Math.PI / 2;
  put(g, sph(1.08, 26), mat(0x8b3a30, 0.5), x, 4.6, z).scale.y = 0.66;
  for (const s of [-1, 1]) put(g, cyl(0.02, 0.02, 4.6, 6), mat(DARK, 0.5), x + s * 0.17, 2.3, z + 1.12);
  for (let i = 0; i < 15; i++) put(g, rbox(0.34, 0.03, 0.03, 0.01), mat(DARK, 0.5), x, 0.3 + i * 0.3, z + 1.12);
}

/** A tower windmill, its cap and sails turned to the lot, and the sails going round in the wind. */
function windmill(): THREE.Group {
  const g = new THREE.Group();
  const white = mat(0xf6f0e2, 0.75);
  put(g, cyl(0.98, 1.6, 4.9, 12), white, 0, 2.45, 0);
  put(g, cyl(1.64, 1.72, 0.45, 12), mat(0x9d968b, 0.95), 0, 0.22, 0);
  for (const y of [1.7, 3.3]) put(g, cyl(1.62 - y * 0.127, 1.64 - y * 0.127, 0.07, 12), mat(0xd9cdb6, 0.8), 0, y, 0);
  put(g, cyl(1.9, 1.75, 0.1, 24), mat(WOOD, 0.7), 0, 2.2, 0);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    put(g, rbox(0.05, 0.42, 0.05, 0.015), white, Math.cos(a) * 1.8, 2.45, Math.sin(a) * 1.8);
  }
  put(g, torus(1.8, 0.03), white, 0, 2.67, 0).rotation.x = Math.PI / 2;
  put(g, sph(1.08, 24), mat(0x5a463a, 0.75), 0, 4.95, 0).scale.set(1, 0.95, 1.1);
  put(g, rbox(0.7, 1.3, 0.1, 0.03), mat(0x2f7f86, 0.5), 0, 0.86, 1.53).rotation.x = -0.125;
  for (const y of [2.95, 3.95])
    put(g, rbox(0.42, 0.5, 0.08, 0.02), mat(0xffd58a, 0.4, 0.7), 0, y, 1.62 - y * 0.127).rotation.x = -0.125;
  const sails = new THREE.Group();
  put(sails, cyl(0.17, 0.17, 0.5, 14), mat(DARK, 0.4), 0, 0, 0).rotation.x = Math.PI / 2;
  const cloth = mat(0xfbf3df, 0.9);
  const spar = mat(WOOD_DARK, 0.7);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    put(arm, rbox(0.09, 3.0, 0.07, 0.02), spar, 0, 1.55, 0.14);
    put(arm, rbox(0.62, 2.2, 0.025, 0.008), cloth, 0.36, 1.85, 0.16).rotation.y = 0.16;
    for (let k = 0; k < 7; k++)
      put(arm, rbox(0.7, 0.035, 0.04, 0.01), spar, 0.36, 0.8 + k * 0.35, 0.18).rotation.y = 0.16;
    put(arm, rbox(0.04, 2.24, 0.04, 0.01), spar, 0.69, 1.85, 0.11);
    arm.rotation.z = (i / 4) * Math.PI * 2;
    sails.add(arm);
  }
  sails.position.set(0, 4.85, 1.35);
  moves(sails, (_, t) => {
    sails.rotation.z = -t * 0.42 - Math.sin(t * 0.31) * 0.12;
  });
  g.add(sails);
  return g;
}

/** A tractor with a trailer of apple crates behind it. */
function tractor(): THREE.Group {
  const g = new THREE.Group();
  const paint = mat(0x3f8a4a, 0.3);
  const tire = mat(0x22252a, 0.9);
  const hub = mat(0xf2c23e, 0.4);
  put(g, rbox(0.62, 0.5, 1.15, 0.09), paint, 0, 0.82, 0.55);
  put(g, rbox(0.56, 0.4, 0.05, 0.02), mat(0x2a2e34, 0.5), 0, 0.82, 1.13);
  for (const s of [-1, 1]) put(g, sph(0.075, 12), mat(0xfff1c2, 0.2, 0.4), s * 0.2, 0.93, 1.13);
  put(g, rbox(0.8, 0.3, 0.8, 0.06), paint, 0, 0.66, -0.35);
  for (const [sx, sz] of [
    [-1, -0.62],
    [1, -0.62],
    [-1, 0.05],
    [1, 0.05],
  ] as const)
    put(g, rbox(0.05, 0.95, 0.05, 0.015), paint, sx * 0.36, 1.25, sz);
  put(g, rbox(0.9, 0.07, 0.88, 0.03), mat(0xf4efe0, 0.5), 0, 1.75, -0.28);
  put(g, rbox(0.4, 0.1, 0.34, 0.04), mat(0x33363c, 0.8), 0, 0.88, -0.42);
  put(g, torus(0.14, 0.02), mat(0x33363c, 0.5), 0, 1.12, -0.02).rotation.x = 1.0;
  put(g, cyl(0.035, 0.035, 0.55, 10), mat(0x33363c, 0.5), 0.18, 1.3, 0.75);
  for (const s of [-1, 1]) {
    for (const [z, r, w] of [
      [-0.42, 0.52, 0.26],
      [0.82, 0.32, 0.18],
    ] as const) {
      put(g, cyl(r, r, w, 26), tire, s * 0.52, r, z).rotation.z = Math.PI / 2;
      put(g, cyl(r * 0.55, r * 0.55, w + 0.02, 18), hub, s * 0.52, r, z).rotation.z = Math.PI / 2;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        put(g, rbox(w, 0.06, 0.05, 0.012), tire, s * 0.52, r + Math.sin(a) * r, z + Math.cos(a) * r).rotation.x = -a;
      }
    }
    put(g, rbox(0.3, 0.05, 0.85, 0.025), paint, s * 0.52, 1.08, -0.42);
  }
  put(g, rbox(1.15, 0.09, 1.9, 0.02), mat(WOOD, 0.8), 0, 0.5, -2.15);
  put(g, rbox(0.07, 0.07, 0.7, 0.02), mat(DARK, 0.6), 0, 0.45, -1.0);
  for (const s of [-1, 1]) put(g, cyl(0.3, 0.3, 0.14, 20), tire, s * 0.55, 0.3, -2.3).rotation.z = Math.PI / 2;
  for (const x of [-0.29, 0.29]) for (const z of [-1.6, -2.2, -2.8]) crate(g, x, 0.55, z, x < 0 ? 0xc73a32 : 0x9cbf45);
  return g;
}

/** A slatted crate heaped with apples. */
function crate(g: G, x: number, y: number, z: number, apple: number) {
  const slat = mat(0xd2a368, 0.85);
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      put(g, rbox(0.52, 0.08, 0.025, 0.008), slat, x, y + 0.05 + i * 0.1, z + s * 0.24);
      put(g, rbox(0.025, 0.08, 0.48, 0.008), slat, x + s * 0.25, y + 0.05 + i * 0.1, z);
    }
  for (let i = 0; i < 12; i++)
    put(
      g,
      sph(0.075, 9),
      mat(apple, 0.35),
      x - 0.17 + (i % 4) * 0.115,
      y + 0.27 + (i % 3 === 1 ? 0.05 : 0),
      z - 0.14 + Math.floor(i / 4) * 0.14,
    );
}

/** Sheep at grass: each stands, puts its head down to graze, and ambles on a little way now and then. */
function sheep(spots: readonly { x: number; z: number; seed: number }[]): THREE.Group {
  const flock = new THREE.Group();
  for (const { x, z, seed } of spots) {
    const g = new THREE.Group();
    const wool = mat(0xf6f1e4, 0.98);
    const face = mat(seed % 4 === 0 ? 0x2f2b2a : 0x4a423e, 0.8);
    put(g, sph(0.33, 16), wool, 0, 0.5, 0).scale.set(0.82, 0.78, 1.15);
    for (let i = 0; i < 22; i++) {
      const y = 1 - (i / 21) * 1.5;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const a = i * 2.4;
      put(g, sph(0.12, 8), wool, Math.cos(a) * r * 0.25, 0.51 + y * 0.23, Math.sin(a) * r * 0.36);
    }
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const)
      put(g, cyl(0.038, 0.032, 0.32, 8), face, sx * 0.14, 0.16, sz * 0.2);
    const head = joint(new THREE.Group());
    put(head, sph(0.12, 14), face, 0, 0, 0.13).scale.set(0.8, 0.9, 1.25);
    put(head, sph(0.1, 10), wool, 0, 0.08, 0.04);
    for (const s of [-1, 1]) {
      put(head, sph(0.05, 8), face, s * 0.12, 0.04, 0.05).scale.set(1.3, 0.45, 0.7);
      put(head, sph(0.016, 6), mat(WHITE, 0.3), s * 0.075, 0.03, 0.21);
    }
    head.position.set(0, 0.63, 0.33);
    g.add(head);
    const turn = hash(seed, 71) * Math.PI * 2;
    moves(g, (t) => {
      // a round of about twenty seconds: graze, look up, walk on a few steps, and back again the next time
      const u = (t / 21 + hash(seed, 72)) % 2;
      const back = u > 1;
      const v = u % 1;
      const walk = THREE.MathUtils.smoothstep(v, 0.72, 0.95);
      const going = v > 0.72 && v < 0.95;
      const along = (back ? 1 - walk : walk) * 1.5;
      const way = turn + (back ? Math.PI : 0);
      g.position.set(
        x + Math.sin(turn) * along,
        going ? Math.abs(Math.sin(t * 7)) * 0.02 : 0,
        z + Math.cos(turn) * along,
      );
      const d = Math.atan2(Math.sin(way - g.rotation.y), Math.cos(way - g.rotation.y));
      g.rotation.y += d * 0.03;
      const down = going ? 0 : THREE.MathUtils.smoothstep(Math.sin(t * 0.55 + seed * 2), -0.2, 0.25);
      head.position.y = 0.63 - down * 0.4;
      head.position.z = 0.33 + down * 0.06;
      head.rotation.x = down * 0.75 + (down > 0.9 ? Math.sin(t * 8 + seed) * 0.07 : 0);
      head.rotation.y = (1 - down) * Math.sin(t * 0.4 + seed) * 0.5;
    });
    flock.add(g);
  }
  return flock;
}

/** A post-and-rail fence from one place to another. */
function fence(g: G, x0: number, z0: number, x1: number, z1: number) {
  const long = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(long / 1.5));
  const turn = -Math.atan2(z1 - z0, x1 - x0);
  const wood = mat(0xa58a68, 0.9);
  for (let i = 0; i <= n; i++)
    put(g, rbox(0.11, 0.8, 0.11, 0.03), wood, x0 + ((x1 - x0) * i) / n, 0.38, z0 + ((z1 - z0) * i) / n);
  for (const y of [0.3, 0.6])
    put(g, rbox(long, 0.08, 0.05, 0.02), wood, (x0 + x1) / 2, y, (z0 + z1) / 2).rotation.y = turn;
}

/** Where the farm starts, behind the orchard's last row. */
export const FARM_Z = -3.2;

/** The farm's field: its fences, west to east and north to south, and where the sheep's paddock ends. */
const fieldOf = (width: number) => ({
  fx0: width * 0.66,
  fx1: width + 6,
  fz0: FARM_Z - 9.5,
  fz1: FARM_Z - 0.6,
  sx1: width * 0.2,
});

/** Whether a spot is in the farm's yard, its field or its buildings, where no grass grows. */
export function inFarm(width: number): (x: number, z: number) => boolean {
  const { fx1, fz1, sx1 } = fieldOf(width);
  return (x, z) => z < fz1 + 0.4 && x > sx1 - 0.2 && x < fx1 + 0.5 && z > FARM_Z - 16;
}

/** The farm behind the orchard: the barn and silo, the farmhouse, a windmill, a kitchen field, hay, and sheep at grass. */
export function buildFarm(width: number): THREE.Group {
  const g = new THREE.Group();
  g.name = 'farm';
  const yard = new THREE.Group();
  put(yard, rbox(13, 0.02, 9, 0.008), mat(0xc9ab78, 0.95), width * 0.42, -0.022, FARM_Z - 5.6).receiveShadow = true;
  const big = new THREE.Group();
  barn(big);
  big.position.set(width * 0.42, 0, FARM_Z - 8.6);
  yard.add(big);
  silo(yard, width * 0.42 + 4.3, FARM_Z - 9.6);
  // hay: round bales in the yard, and some set on end
  const hay = mat(0xdcb75a, 0.97);
  const twine = mat(0xb58f3d, 0.9);
  for (const [x, z, end, turn] of [
    [width * 0.42 + 4.4, FARM_Z - 6.2, 0, 0.3],
    [width * 0.42 + 5.7, FARM_Z - 6.5, 0, 0.1],
    [width * 0.42 + 5.1, FARM_Z - 4.7, 1, 0],
    [width * 0.42 - 3.9, FARM_Z - 4.4, 0, 1.2],
    [width * 0.42 - 5.2, FARM_Z - 4.0, 1, 0],
  ] as const) {
    const bale = new THREE.Group();
    put(bale, cyl(0.62, 0.62, 1.05, 26), hay, 0, 0, 0);
    for (const y of [-0.3, 0, 0.3]) put(bale, torus(0.622, 0.012), twine, 0, y, 0).rotation.x = Math.PI / 2;
    for (const s of [-1, 1])
      for (const r of [0.48, 0.32, 0.16]) put(bale, torus(r, 0.022), twine, 0, s * 0.525, 0).rotation.x = Math.PI / 2;
    bale.position.set(x, end ? 0.52 : 0.6, z);
    if (!end) bale.rotation.set(0, turn, Math.PI / 2);
    yard.add(bale);
  }
  for (const [x, z, y] of [
    [0, 0, 0],
    [0.62, 0.1, 0],
    [0.3, 0.05, 0.36],
  ] as const)
    crate(yard, width * 0.42 - 2.2 + x, y, FARM_Z - 4.4 + z, y ? 0x9cbf45 : 0xc73a32);
  // the fields' fences
  const { fx0, fx1, fz0, fz1, sx1 } = fieldOf(width);
  fence(yard, fx0, fz1, fx1, fz1);
  fence(yard, fx0, fz0, fx1, fz0);
  fence(yard, fx0, fz0, fx0, fz1);
  fence(yard, fx1, fz0, fx1, fz1);
  const sx0 = -14;
  fence(yard, sx0, fz1, sx1, fz1);
  fence(yard, sx1, fz1, sx1, fz0 - 2);
  g.add(yard);
  // a kitchen field: turned earth in ridges, with cabbages in some rows and pumpkins in the others
  const [ridges, leaves, pumpkins, stalks]: [Copy[], Copy[], Copy[], Copy[]] = [[], [], [], []];
  for (let r = 0; r < 8; r++) {
    const z = fz1 - 0.9 - r * 1.02;
    ridges.push({ x: (fx0 + fx1) / 2, y: -0.02, z, sx: fx1 - fx0 - 0.8, sy: 0.13, sz: 0.34 });
    for (let x = fx0 + 0.9, i = 0; x < fx1 - 0.6; x += 0.8, i++) {
      const [px, pz, s] = [x + hash(r, i) * 0.16, z + (hash(i, r) - 0.5) * 0.12, 0.8 + hash(i + 3, r) * 0.45];
      if (r % 2) {
        pumpkins.push({
          x: px,
          y: 0.2 * s,
          z: pz,
          sx: 0.26 * s,
          sy: 0.2 * s,
          ry: i,
          color: [0xe8842c, 0xdc7424, 0xf09a3c][i % 3] ?? CREAM,
        });
        stalks.push({ x: px, y: 0.41 * s, z: pz, rz: 0.3, color: 0x6d7a3a });
      }
      leaves.push({
        x: px + (r % 2 ? 0.28 : 0),
        y: r % 2 ? 0.09 : 0.17,
        z: pz + (r % 2 ? 0.1 : 0),
        sx: r % 2 ? 0.17 : 0.25 * s,
        sy: r % 2 ? 0.1 : 0.21 * s,
        ry: i,
        color: r % 2 ? 0x57923f : ([0x7fb865, 0x8fc477, 0x93789e][Math.floor(r / 2) % 3] ?? CREAM),
      });
    }
  }
  const pumpkin = cached('pumpkin', () => {
    const geo = new THREE.SphereGeometry(1, 18, 8);
    const at = geo.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      const rib = 0.87 + 0.13 * Math.abs(Math.sin(Math.atan2(z, x) * 4.5)) ** 0.5;
      at.setXYZ(i, x * rib, y * (1 - 0.18 * Math.max(0, 1 - Math.hypot(x, z) * 2.4)), z * rib);
    }
    geo.computeVertexNormals();
    return geo;
  });
  g.add(
    copies(sph(0.5, 12), mat(0x6b4a30, 0.98), ridges),
    copies(leafBall(9, 44, 0.8, 0.6), GREENS, leaves),
    copies(pumpkin, PUMPKIN, pumpkins),
    copies(cyl(0.02, 0.035, 0.12, 6), PUMPKIN, stalks, false),
  );
  const mill = windmill();
  mill.position.set(width * 0.2 + 2.6, 0, FARM_Z - 8.4);
  mill.rotation.y = 0.35;
  const { home: house, chimney } = cottage(2);
  house.position.set(width * 0.7, 0, FARM_Z - 14);
  house.scale.setScalar(1.2);
  const plow = tractor();
  plow.position.set(width * 0.42 + 0.8, 0, FARM_Z - 2.7);
  plow.rotation.y = 1.25;
  g.add(mill, house, plow, smoke([chimney()]));
  const flock = [];
  for (let i = 0; i < 11; i++)
    flock.push({ x: sx0 + 3 + hash(i, 81) * (sx1 - sx0 - 5), z: fz1 - 1.6 - hash(i, 82) * 7.5, seed: i });
  g.add(sheep(flock));
  g.add(meadow(-18, width + 18, FARM_Z - 18, FARM_Z + 1, inFarm(width)));
  return bake(g);
}
