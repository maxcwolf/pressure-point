// The Boardwalk's seafront drawn Full: a wide beach with umbrellas, towels and a lifeguard's chair, a sea that rolls
// in and breaks along the sand, a planked walk behind the huts under strings of lights, and a pier with a wheel that
// turns. The sea is one flat sheet: its color, its ripples and its foam are worked out for each spot as it is drawn.

import * as THREE from 'three';

import { cyl, mat, put, sph, torus, WHITE, WOOD, WOOD_DARK } from '../models/parts';
import { hash } from '../shared';
import { sway } from '../wind';
import { bake, joint } from './bake';
import { fronds, grassClump } from './foliage';
import { copies, type Copy, moves, WATER_TIME } from './instances';
import { DUNE_GRASS } from './seasons';
import { capsule, plank, rbox } from './shapes';

/** Where the sand gives way to the sea, on a still day. */
export const SHORE_Z = -5.4;

const SEA_PARS = /* glsl */ `
uniform float waterTime;
float seaHash( vec2 p ) { p = fract( p * vec2( 127.34, 311.7 ) ); p += dot( p, p + 34.5 ); return fract( p.x * p.y ); }
float seaNoise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p ); f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
  return mix( mix( seaHash( i ), seaHash( i + vec2( 1, 0 ) ), f.x ), mix( seaHash( i + vec2( 0, 1 ) ), seaHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}
float swell( vec2 p, float t ) {
  return seaNoise( p * 0.55 + vec2( t * 0.16, t * 0.3 ) ) * 0.6 + seaNoise( p * 1.5 + vec2( -t * 0.32, t * 0.42 ) ) * 0.3 + seaNoise( p * 3.7 + vec2( t * 0.5, t * 0.3 ) ) * 0.14;
}
`;

const SEA_COLOR = /* glsl */ `
  float seaT = waterTime;
  vec3 seaAt = ( ( vec4( -vViewPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
  // each stretch of shore has its own wave washing up it, a little out of step with the next
  float stretch = seaNoise( vec2( seaAt.x * 0.17, 3.0 ) );
  float wash = sin( seaT * 0.62 + stretch * 7.0 ) * 0.5 + 0.5;
  float edge = ${SHORE_Z.toFixed(1)} + ( seaNoise( vec2( seaAt.x * 0.42, 1.0 ) ) - 0.5 ) * 1.1 + wash * 0.75;
  float out_ = edge - seaAt.z;
  if ( out_ < 0.0 ) discard;
  float h = swell( seaAt.xz, seaT );
  float hx = swell( seaAt.xz + vec2( 0.12, 0.0 ), seaT ), hz = swell( seaAt.xz + vec2( 0.0, 0.12 ), seaT );
  vec3 shallow = vec3( 0.23, 0.68, 0.63 ), mid = vec3( 0.03, 0.36, 0.43 ), deep = vec3( 0.01, 0.16, 0.27 );
  float depth_ = 1.0 - exp( -out_ * 0.24 );
  vec3 sea = mix( shallow, mid, smoothstep( 0.0, 0.62, depth_ ) );
  sea = mix( sea, deep, smoothstep( 0.6, 1.0, depth_ ) );
  sea *= 0.82 + h * 0.42;
  // sand shows through where it is a hand deep
  sea = mix( vec3( 0.62, 0.56, 0.38 ), sea, smoothstep( 0.0, 1.1, out_ ) );
  float lace = seaNoise( seaAt.xz * 3.1 + vec2( seaT * 0.2, 0.0 ) ) * 0.6 + seaNoise( seaAt.xz * 7.3 ) * 0.4;
  float foam = smoothstep( 0.34, 0.0, out_ - lace * 0.22 );
  foam = max( foam, smoothstep( 0.62, 0.75, lace ) * smoothstep( 1.5, 0.2, out_ ) * 0.8 );
  // breakers rolling in, each a broken line of white with a dark face before it
  float roll = out_ * 0.95 + seaT * 0.62 + stretch * 2.2 + seaNoise( vec2( seaAt.x * 0.33, seaT * 0.1 ) ) * 1.3;
  float crest = pow( max( 0.0, sin( roll ) ), 14.0 );
  float near_ = smoothstep( 7.5, 1.2, out_ );
  foam = max( foam, crest * near_ * smoothstep( 0.3, 0.62, lace + near_ * 0.2 ) );
  sea *= 1.0 - 0.22 * pow( max( 0.0, sin( roll + 0.55 ) ), 8.0 ) * near_;
  // and a cat's paw of white here and there further out
  foam = max( foam, smoothstep( 0.8, 0.9, seaNoise( seaAt.xz * vec2( 0.5, 1.4 ) + vec2( seaT * 0.24, seaT * 0.12 ) ) ) * smoothstep( 0.5, 0.7, lace ) * 0.55 );
  diffuseColor.rgb = mix( sea, vec3( 0.95, 0.98, 0.98 ), clamp( foam, 0.0, 1.0 ) );
  vec3 seaUp = normalize( vec3( ( h - hx ) * 1.3, 1.0, ( h - hz ) * 1.3 ) );
`;

/** The sea's material, made once. */
let seaMaterial: THREE.MeshStandardMaterial | null = null;

/** The sea: a sheet that is colored, rippled and foamed as it is drawn. */
function sea(): THREE.MeshStandardMaterial {
  if (seaMaterial) return seaMaterial;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16 });
  /** The water is worked out where a plain material reads its color. */
  m.onBeforeCompile = (shader) => {
    shader.uniforms.waterTime = WATER_TIME;
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${SEA_PARS}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${SEA_COLOR}`)
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix( 0.3, 0.9, clamp( foam, 0.0, 1.0 ) );',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = normalize( ( viewMatrix * vec4( seaUp, 0.0 ) ).xyz );',
      )
      // what stands in it shows in it
      .replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\ngl_FragColor.a = 1.0 - 0.42 * ( 1.0 - clamp( foam, 0.0, 1.0 ) ) * smoothstep( 0.4, 2.0, out_ );',
      );
  };
  /** The sea is a program of its own. */
  m.customProgramCacheKey = () => 'sea';
  seaMaterial = m;
  return m;
}

/** Wet sand: a soft dark band the waves have just left. */
function wetSand(width: number): THREE.Mesh {
  const c = Object.assign(document.createElement('canvas'), { width: 4, height: 64 });
  const ctx = c.getContext('2d');
  if (ctx) {
    const fade = ctx.createLinearGradient(0, 0, 0, 64);
    fade.addColorStop(0, 'rgba(120,92,52,0.62)');
    fade.addColorStop(0.55, 'rgba(128,100,60,0.4)');
    fade.addColorStop(1, 'rgba(140,110,70,0)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 4, 64);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const band = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 3.4).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.35, depthWrite: false }),
  );
  band.position.set(width / 2, -0.022, SHORE_Z + 1.1);
  band.receiveShadow = true;
  return band;
}

const PARASOLS = [
  [0xe8604c, 0xfff5e4],
  [0x2f9fb0, 0xfff5e4],
  [0xf3c14d, 0xfff5e4],
  [0xf08fa6, 0xfff5e4],
  [0x57a878, 0xfff5e4],
] as const;

/** A parasol's canopy: eight panels, every other one in the second color, scalloped at the hem. */
function canopy(which: 0 | 1): THREE.BufferGeometry {
  const at: number[] = [];
  const N = 8;
  const R = 0.95;
  const top = new THREE.Vector3(0, 0.36, 0);
  const steps = 4;
  /** A point on the canopy so far out, at an angle. */
  const on = (a: number, k: number) => {
    const sag = 0.36 * (1 - k * k * 0.95);
    return new THREE.Vector3(Math.cos(a) * R * k, sag, Math.sin(a) * R * k);
  };
  for (let i = 0; i < N; i++) {
    if (i % 2 !== which) continue;
    const [a, b] = [(i / N) * Math.PI * 2, ((i + 1) / N) * Math.PI * 2];
    for (let s = 0; s < steps; s++) {
      const [k0, k1] = [s / steps, (s + 1) / steps];
      const quad = [s ? on(a, k0) : top, on(a, k1), on(b, k1), s ? on(b, k0) : top];
      for (const j of [0, 2, 1, 0, 3, 2, 0, 1, 2, 0, 2, 3]) {
        const p = quad[j] ?? top;
        at.push(p.x, p.y, p.z);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.computeVertexNormals();
  return g;
}

/** The beach's furniture, from the huts down to the water. */
function beachLife(width: number, pierX: number): THREE.Group {
  const g = new THREE.Group();
  const poles: Copy[] = [];
  const first: Copy[] = [];
  const second: Copy[] = [];
  const towels: Copy[] = [];
  const stripes: Copy[] = [];
  const beds: Copy[] = [];
  const backs: Copy[] = [];
  const balls: Copy[] = [];
  for (let i = 0; i < 34; i++) {
    const x = -13 + i * 2.35 + (hash(i, 2) - 0.5) * 1.1;
    const z = -1.35 - hash(i, 3) * 2.3;
    if (x > width + 14 || Math.abs(x - pierX) < 2.4) continue;
    const [a, b] = PARASOLS[Math.floor(hash(i, 4) * PARASOLS.length)] ?? PARASOLS[0];
    const lean = (hash(i, 5) - 0.5) * 0.3;
    if (hash(i, 6) < 0.72) {
      poles.push({ x, y: 0.62, z, rz: lean });
      for (const [list, color] of [
        [first, a],
        [second, b],
      ] as const)
        list.push({ x: x - Math.sin(lean) * 0.62, y: 1.12, z, rz: lean, ry: hash(i, 7) * 3, color });
    }
    if (hash(i, 8) < 0.55) {
      const turn = (hash(i, 9) - 0.5) * 0.5;
      beds.push({ x: x + 0.55, y: 0.17, z: z + 0.1, ry: turn });
      backs.push({ x: x + 0.55, y: 0.17, z: z + 0.1, ry: turn });
    } else {
      const c = PARASOLS[Math.floor(hash(i, 10) * PARASOLS.length)]?.[0] ?? 0xe8604c;
      const turn = (hash(i, 11) - 0.5) * 0.9;
      towels.push({ x: x + 0.5, y: 0.012, z, ry: turn, color: c });
      for (const s of [-0.38, 0.38])
        stripes.push({ x: x + 0.5 + Math.sin(turn) * s, y: 0.016, z: z + Math.cos(turn) * s, ry: turn });
    }
    if (hash(i, 12) < 0.22) balls.push({ x: x - 0.7, y: 0.13, z: z + 0.5, ry: i, rx: i });
  }
  g.add(copies(cyl(0.022, 0.022, 1.3, 8), mat(0xf4efe4, 0.4), poles));
  const cloth = mat(0xffffff, 0.8).clone();
  g.add(copies(canopy(0), cloth, first), copies(canopy(1), cloth, second));
  g.add(copies(rbox(0.6, 0.02, 1.25, 0.008), mat(0xffffff, 0.92), towels, false));
  g.add(copies(rbox(0.6, 0.02, 0.09, 0.006), mat(0xfff8ec, 0.92), stripes, false));
  // loungers: a slatted bed, its back propped up
  const bed = new THREE.Group();
  for (let i = 0; i < 5; i++) put(bed, rbox(0.56, 0.03, 0.13, 0.012), mat(WHITE, 0.45), 0, 0.02, 0.5 - i * 0.16);
  if (beds.length) {
    g.add(copies(rbox(0.56, 0.05, 0.9, 0.02), mat(0xfaf5ea, 0.5), beds));
    g.add(
      copies(
        rbox(0.56, 0.05, 0.55, 0.02),
        mat(0xfaf5ea, 0.5),
        backs.map((b) => ({ ...b, y: 0.31, z: b.z - 0.62, rx: 0.65 })),
      ),
    );
    g.add(
      copies(
        rbox(0.5, 0.05, 0.86, 0.025),
        mat(0x58b7bd, 0.85),
        beds.map((b) => ({ ...b, y: 0.215 })),
        false,
      ),
    );
  }
  if (balls.length) {
    g.add(copies(sph(0.13, 18), mat(0xfff5e4, 0.35), balls));
    g.add(copies(torus(0.112, 0.03), mat(0xe8604c, 0.35), balls, false));
  }
  // the lifeguard's chair, and a ring hung on it
  const tower = new THREE.Group();
  const white = mat(0xfaf6ec, 0.45);
  for (const [x, z] of [
    [-0.4, -0.35],
    [0.4, -0.35],
    [-0.4, 0.35],
    [0.4, 0.35],
  ] as const)
    put(tower, capsule(0.04, 1.4), white, x * 1.05, 0.72, z * 1.05).rotation.set(-z * 0.25, 0, x * 0.2);
  for (const y of [0.35, 0.7, 1.05]) put(tower, rbox(0.8, 0.05, 0.05, 0.015), white, 0, y, 0.38 - y * 0.06);
  put(tower, rbox(0.95, 0.07, 0.85, 0.025), mat(WOOD, 0.5), 0, 1.42, 0);
  put(tower, rbox(0.8, 0.62, 0.07, 0.03), mat(0xe8604c, 0.45), 0, 1.78, -0.34);
  put(tower, rbox(0.8, 0.09, 0.5, 0.03), mat(0xe8604c, 0.45), 0, 1.5, -0.08);
  put(tower, torus(0.17, 0.05), mat(0xffa14a, 0.5), 0.52, 1.15, 0.1).rotation.y = Math.PI / 2;
  put(tower, cyl(0.02, 0.02, 1.3, 8), white, -0.42, 2.2, -0.36);
  const flag = put(tower, rbox(0.42, 0.26, 0.012, 0.004), mat(0xf3c14d, 0.8), -0.2, 2.7, -0.36);
  tower.position.set(pierX - 7.5, 0, -3.7);
  tower.rotation.y = Math.PI;
  joint(flag);
  moves(tower, (_, t) => {
    flag.rotation.y = Math.sin(t * 2.6) * 0.32;
    flag.rotation.z = Math.sin(t * 3.7) * 0.05;
  });
  g.add(tower);
  // boards stood up in the sand, and a castle somebody was proud of
  const boards: Copy[] = [0, 1, 2, 3].map((i) => ({
    x: pierX + 5.2 + i * 0.42,
    y: 0.62,
    z: -1.3 + (i % 2) * 0.1,
    sx: 0.17,
    sy: 0.72,
    sz: 0.035,
    rx: -0.12,
    rz: (i - 1.5) * 0.05,
    color: [0xf3c14d, 0x2f9fb0, 0xf08fa6, 0xfff5e4][i] ?? 0xfff5e4,
  }));
  g.add(copies(sph(1, 20), mat(0xffffff, 0.3), boards));
  const castle = new THREE.Group();
  const sand = mat(0xd9bd80, 0.95);
  put(castle, cyl(0.5, 0.62, 0.16, 24), sand, 0, 0.08, 0);
  for (const [x, z, h] of [
    [0, 0, 0.55],
    [-0.3, 0.2, 0.36],
    [0.3, 0.18, 0.36],
    [0.02, -0.32, 0.34],
  ] as const) {
    put(castle, cyl(0.11, 0.14, h, 16), sand, x, h / 2 + 0.1, z);
    put(castle, cyl(0.004, 0.13, 0.16, 16), sand, x, h + 0.18, z);
  }
  put(castle, cyl(0.007, 0.007, 0.24, 6), mat(WOOD_DARK), 0, 0.88, 0);
  put(castle, rbox(0.14, 0.08, 0.01, 0.003), mat(0xe8604c), 0.075, 0.95, 0);
  castle.position.set(pierX - 3.4, 0, -3.1);
  g.add(castle);
  return g;
}

/** A palm: a trunk that leans and curves, ringed, and a crown of arching fronds. */
export function buildPalms(spots: readonly { x: number; z: number; seed: number }[]): THREE.Group {
  const g = new THREE.Group();
  if (!spots.length) return g;
  const rings: Copy[] = [];
  const crowns: Copy[] = [];
  const nuts: Copy[] = [];
  for (const { x, z, seed } of spots) {
    const tall = 2.7 + 0.9 * hash(seed, 1);
    const way = hash(seed, 2) * Math.PI * 2;
    const lean = 0.25 + 0.4 * hash(seed, 3);
    const n = 13;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const off = lean * t * t * 1.5;
      const px = x + Math.cos(way) * off;
      const pz = z + Math.sin(way) * off;
      rings.push({
        x: px,
        y: (t + 0.5 / n) * tall,
        z: pz,
        sx: 0.15 - 0.065 * t,
        sy: tall / n / 0.8,
        sz: 0.15 - 0.065 * t,
        rz: -Math.cos(way) * lean * t * 0.9,
        rx: Math.sin(way) * lean * t * 0.9,
        color: i % 2 ? 0xa9845c : 0x97734e,
      });
    }
    const [cx, cz] = [x + Math.cos(way) * lean * 1.4, z + Math.sin(way) * lean * 1.4];
    crowns.push({ x: cx, y: tall - 0.06, z: cz, sx: 0.95 + 0.25 * hash(seed, 4), ry: seed });
    for (const a of [0, 2.1, 4.2])
      nuts.push({ x: cx + Math.cos(a) * 0.12, y: tall - 0.13, z: cz + Math.sin(a) * 0.12, sx: 0.09 });
  }
  g.add(copies(cyl(0.86, 1.08, 0.86, 14), mat(0xffffff, 0.85), rings));
  g.add(copies(fronds(15, 1.65, 0.75, 1.35, 7), palmLeaf(), crowns));
  g.add(copies(sph(1, 12), mat(0x8a6a3f, 0.7), nuts));
  return g;
}

let palmGreen: THREE.MeshStandardMaterial | null = null;
/** The palms' green, which sways in the wind. */
function palmLeaf() {
  palmGreen ??= sway(new THREE.MeshStandardMaterial({ color: 0x5fae52, roughness: 0.5 }), 0.012);
  return palmGreen;
}

/** The walk behind the huts: planks on edge boards, with strings of lights on poles along it. */
function promenade(width: number): THREE.Group {
  const g = new THREE.Group();
  const planks: Copy[] = [];
  const [z0, z1] = [1.36, 2.62];
  for (let x = -16; x < width + 16; x += 0.21) {
    const n = Math.round(x * 10);
    const k = 0.84 + 0.26 * hash(n, 5);
    planks.push({
      x,
      y: 0.03 + 0.006 * hash(n, 6),
      z: (z0 + z1) / 2,
      color: new THREE.Color(0xc79f6c).multiplyScalar(k).getHex(),
    });
  }
  g.add(copies(plank(0.19, 0.05, z1 - z0), mat(0xffffff, 0.75), planks, false));
  const poles: Copy[] = [];
  const bulbs: Copy[] = [];
  const cords: Copy[] = [];
  for (let x = -14; x < width + 14; x += 4) {
    poles.push({ x, y: 1.05, z: z1 + 0.02 });
    // the cord sags between one pole and the next, a bulb every so often
    for (let i = 1; i <= 8; i++) {
      const t = i / 9;
      const y = 2.05 - Math.sin(t * Math.PI) * 0.36;
      bulbs.push({ x: x + t * 4, y: y - 0.05, z: z1 + 0.02, sx: 0.05 });
    }
    for (let i = 0; i < 9; i++) {
      const [a, b] = [i / 9, (i + 1) / 9];
      const [ya, yb] = [2.05 - Math.sin(a * Math.PI) * 0.36, 2.05 - Math.sin(b * Math.PI) * 0.36];
      cords.push({
        x: x + (a + b) * 2,
        y: (ya + yb) / 2,
        z: z1 + 0.02,
        rz: Math.atan2(yb - ya, 4 / 9),
        sy: 1,
        sx: 0.46,
        sz: 1,
      });
    }
  }
  g.add(copies(cyl(0.035, 0.045, 2.1, 10), mat(0x2f6f73, 0.5), poles));
  g.add(copies(plank(1, 0.012, 0.012), mat(0x2b3038, 0.7), cords, false));
  g.add(copies(sph(1, 10), mat(0xffdc9a, 0.3, 1.9), bulbs, false));
  return g;
}

/** The cars of the wheel, by color, round it. */
const GONDOLAS = [0xe8604c, 0xf3c14d, 0x2f9fb0, 0xf08fa6, 0x57a878, 0x8a6fc0, 0xf08a4b, 0x4fb3e0, 0xe8604c, 0xf3c14d];

/** The pier: decking on piles out over the water, two stalls, lamps, and a wheel that turns at the end of it. */
function pier(x: number): THREE.Group {
  const g = new THREE.Group();
  const [z0, z1] = [-2.6, -15.5];
  const W = 3.2;
  const deck: Copy[] = [];
  for (let z = z0; z > z1; z -= 0.22) {
    const n = Math.round(z * 10);
    deck.push({ x, y: 0.62, z, color: new THREE.Color(0xc79f6c).multiplyScalar(0.8 + 0.28 * hash(n, 5)).getHex() });
  }
  g.add(copies(plank(W, 0.07, 0.2), mat(0xffffff, 0.75), deck));
  const still = new THREE.Group();
  const pile = mat(0x7a5a3e, 0.85);
  const rail = mat(0xfaf6ec, 0.45);
  for (let z = z0 - 0.4; z > z1; z -= 1.9) {
    for (const s of [-1, 1]) {
      put(still, cyl(0.1, 0.12, 0.9, 12), pile, x + s * (W / 2 - 0.2), 0.2, z);
      put(still, rbox(0.07, 0.5, 0.07, 0.02), rail, x + s * (W / 2 - 0.06), 0.9, z);
    }
    put(still, rbox(W, 0.12, 0.12, 0.03), pile, x, 0.52, z);
  }
  for (const s of [-1, 1])
    for (const y of [0.92, 1.14])
      put(still, rbox(0.05, 0.05, z0 - z1 - 0.4, 0.015), rail, x + s * (W / 2 - 0.06), y, (z0 + z1) / 2);
  // steps up from the sand
  for (let i = 0; i < 3; i++)
    put(still, rbox(1.6, 0.16, 0.34, 0.03), mat(WOOD, 0.6), x, 0.12 + i * 0.18, z0 + 0.95 - i * 0.3);
  // two stalls with striped awnings
  for (const [sx, sz, c] of [
    [-0.85, -5.6, 0xe8604c],
    [-0.85, -8.2, 0x2f9fb0],
  ] as const) {
    put(still, rbox(0.95, 0.85, 1.5, 0.05), mat(0xfaf2e0, 0.55), x + sx, 1.08, sz);
    put(still, rbox(0.06, 0.4, 1.2, 0.02), mat(0x4a3a30, 0.6), x + sx + 0.46, 1.28, sz);
    put(still, rbox(0.3, 0.05, 1.4, 0.02), mat(WOOD, 0.5), x + sx + 0.55, 1.06, sz);
    for (let i = 0; i < 7; i++) {
      const strip = put(
        still,
        rbox(1.35, 0.05, 0.236, 0.02),
        mat(i % 2 ? 0xfff5e4 : c, 0.7),
        x + sx + 0.12,
        1.72,
        sz - 0.71 + i * 0.236,
      );
      strip.rotation.z = -0.24;
    }
    put(still, rbox(0.06, 0.26, 0.9, 0.02), mat(c, 0.5, 0.35), x + sx + 0.1, 2.0, sz);
  }
  for (const z of [-4, -7, -10])
    for (const s of [-1, 1]) {
      put(still, cyl(0.03, 0.04, 1.3, 10), mat(0x2f6f73, 0.5), x + s * (W / 2 - 0.1), 1.3, z);
      put(still, sph(0.1, 14), mat(0xffe2a6, 0.3, 1.6), x + s * (W / 2 - 0.1), 2.0, z).castShadow = false;
    }
  g.add(still);

  // the wheel, turned to face the way the game opens
  const wheel = joint(new THREE.Group());
  const R = 2.7;
  const paint = mat(0xfaf6ec, 0.4);
  const teal = mat(0x2fa8a0, 0.45);
  for (const side of [-0.32, 0.32]) {
    const rim = put(wheel, new THREE.TorusGeometry(R, 0.055, 10, 72), paint, 0, 0, side);
    rim.castShadow = true;
    put(wheel, new THREE.TorusGeometry(R * 0.62, 0.032, 8, 60), teal, 0, 0, side);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const spoke = put(wheel, rbox(R, 0.04, 0.04, 0.012), paint, (Math.cos(a) * R) / 2, (Math.sin(a) * R) / 2, side);
      spoke.rotation.z = a;
    }
  }
  put(wheel, cyl(0.24, 0.24, 0.85, 24), mat(0xe8604c, 0.4), 0, 0, 0).rotation.x = Math.PI / 2;
  put(wheel, sph(0.16, 16), mat(0xf3c14d, 0.3), 0, 0, 0.44);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    put(wheel, sph(0.05, 8), mat(0xffdc9a, 0.3, 2.0), Math.cos(a) * R, Math.sin(a) * R, 0.39).castShadow = false;
  }
  const cars = GONDOLAS.map((color, i) => {
    const c = joint(new THREE.Group());
    put(c, rbox(0.5, 0.3, 0.52, 0.09), mat(color, 0.4), 0, -0.42, 0);
    put(c, rbox(0.58, 0.07, 0.6, 0.03), mat(color, 0.4), 0, 0.0, 0);
    for (const sx of [-0.21, 0.21])
      for (const sz of [-0.2, 0.2]) put(c, cyl(0.015, 0.015, 0.34, 6), paint, sx, -0.17, sz);
    const a = (i / GONDOLAS.length) * Math.PI * 2;
    c.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
    wheel.add(c);
    return c;
  });
  const stand = new THREE.Group();
  for (const z of [-0.62, 0.62])
    for (const s of [-1, 1]) {
      const leg = put(stand, rbox(0.13, 3.5, 0.11, 0.03), teal, s * 0.72, 1.62, z);
      leg.rotation.z = s * 0.43;
    }
  put(stand, rbox(2.9, 0.16, 1.7, 0.05), mat(0xe8604c, 0.5), 0, 0.08, 0);
  const fair = new THREE.Group();
  wheel.position.y = 3.2;
  fair.add(stand, wheel);
  fair.position.set(x, 0.65, -13.6);
  fair.rotation.y = Math.PI / 5;
  moves(fair, (t) => {
    wheel.rotation.z = t * 0.14;
    cars.forEach((c, i) => (c.rotation.z = -wheel.rotation.z + Math.sin(t * 1.3 + i) * 0.05));
  });
  const base: Copy[] = [];
  for (let z = -11.4; z > -15.8; z -= 0.22) base.push({ x, y: 0.61, z, color: 0xb18a5a });
  g.add(copies(plank(5, 0.07, 0.2), mat(0xffffff, 0.75), base));
  g.add(fair);
  return g;
}

/** Little boats out on the water, rocking, and a buoy or two. */
function boats(width: number): THREE.Group {
  const g = new THREE.Group();
  for (const [i, x, z, color, k] of [
    [0, width * 0.32, -12, 0xe8604c, 1],
    [1, width * 0.86, -16, 0x2f9fb0, 1.15],
    [2, width * 0.08, -19, 0xf3c14d, 1.1],
  ] as const) {
    const b = new THREE.Group();
    const hull = put(b, sph(0.5, 22), mat(color, 0.35), 0, 0.12, 0);
    hull.scale.set(1.7, 0.46, 0.62);
    put(b, rbox(1.25, 0.06, 0.46, 0.025), mat(WOOD, 0.5), 0, 0.27, 0);
    put(b, cyl(0.025, 0.03, 2.2, 8), mat(WOOD_DARK, 0.5), 0.1, 1.35, 0);
    const shape = new THREE.Shape([
      new THREE.Vector2(0, 0),
      new THREE.Vector2(-0.95, 0.05),
      new THREE.Vector2(0, 1.85),
    ]);
    const jib = new THREE.Shape([
      new THREE.Vector2(0.08, 0.05),
      new THREE.Vector2(0.7, 0.02),
      new THREE.Vector2(0.08, 1.5),
    ]);
    for (const s of [shape, jib])
      put(b, new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), mat(0xfff8ea, 0.8), 0.07, 0.48, -0.01);
    b.position.set(x, 0, z);
    b.scale.setScalar(k);
    moves(b, (t, air) => {
      b.position.x = x + ((t * 0.18 + i * 3) % 14) - 7;
      b.position.y = Math.sin(air * 1.1 + i) * 0.05;
      b.rotation.set(Math.sin(air * 0.9 + i) * 0.07, 0.3, Math.sin(air * 1.2 + i * 2) * 0.05);
    });
    g.add(b);
  }
  return g;
}

/** The whole seafront behind a lot this wide, with the pier at `pierX`. */
export function buildSeafront(width: number, pierX: number): THREE.Group {
  const g = new THREE.Group();
  g.name = 'seafront';
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(400, 200).rotateX(-Math.PI / 2), sea());
  sheet.position.set(width / 2, -0.015, SHORE_Z + 2 - 100);
  sheet.receiveShadow = true;
  g.add(sheet, wetSand(width), beachLife(width, pierX), promenade(width), pier(pierX), boats(width));
  const palms = [];
  for (let i = 0; i < 9; i++) {
    const x = -9 + i * 7.3 + hash(i, 31) * 2;
    if (Math.abs(x - pierX) > 3 && x < width + 12) palms.push({ x, z: -0.55, seed: i + 3 });
  }
  // a few more past the building's west end, clear of anything a player would want to see
  for (const [i, x, z] of [
    [0, -5.5, 4.6],
    [1, -7.6, 8.4],
    [2, -5.2, 12.6],
    [3, -9.4, 15.4],
  ] as const)
    palms.push({ x, z, seed: 40 + i });
  g.add(buildPalms(palms));
  const dune: Copy[] = [];
  for (let i = 0; i < 90; i++)
    dune.push({
      x: -14 + hash(i, 41) * (width + 28),
      z: -0.35 + hash(i, 42) * 0.5,
      sx: 1.1 + hash(i, 43) * 0.8,
      ry: i,
      color: hash(i, 44) > 0.5 ? 0xb5c46a : 0x9bb85a,
    });
  for (let i = 0; i < 70; i++)
    dune.push({
      x: -3 - hash(i, 51) * 13,
      z: 3.4 + hash(i, 52) * 15,
      sx: 0.9 + hash(i, 53) * 0.8,
      ry: i,
      color: hash(i, 54) > 0.5 ? 0xb5c46a : 0x9bb85a,
    });
  g.add(copies(grassClump(5), DUNE_GRASS, dune, false));
  return bake(g, true);
}
