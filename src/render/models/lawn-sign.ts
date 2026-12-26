// The center's name on its front lawn: a painted board with an arched top, framed, and hung on brackets between two
// square posts that stand outside it, each in a small bed of shrubs and flowers. The name is on the street's side alone:
// the back is bare boards within the frame.

import * as THREE from 'three';

import { TITLE_LINES } from '../../core/data';
import { must } from '../../core/util';
import { fancy } from '../fx';
import type { SETTINGS } from '../setting';
import { hash } from '../shared';
import { SIGN_LEG, SIGN_TOP } from '../sign';
import { crownOf } from '../surroundings/foliage';
import { copies, type Copy } from '../surroundings/instances';
import { BLOSSOM, SHRUB } from '../surroundings/seasons';
import { mergeStill } from './merge';
import { bevel, blob, cached, cyl, mat, put, soft, sph, WOOD_DARK } from './parts';

const TEAL = 0x2fa8a0;
const GOLD = 0xe0a83a;
const STONE = 0xb9b2a6;
const RAW_WOOD = 0xc39a68;
const IRON = 0x3d4a54;

/** How wide a post is, and how much air there is between a post and the board, which the brackets cross. */
const POST = 0.17;
const GAP = 0.05;
/** Half the board's width, how high its foot hangs, and its height at the shoulders and at the top of its arch. */
const HALF = SIGN_LEG - POST / 2 - GAP;
const FOOT = 0.6;
const SHOULDER = 0.86;
const CROWN = SIGN_TOP - FOOT;
/** How wide the frame is round the painted face. */
const FRAME = 0.075;

/** The board's outline, drawn in from its edge by so much: square shoulders with an arch rising between them. */
function outline(inset: number): THREE.Shape {
  const [w, h, top, r] = [HALF - inset, SHOULDER - inset, CROWN - inset, 0.09 - inset / 2];
  const arch = 0.95 - inset;
  const s = new THREE.Shape();
  s.moveTo(-w + r, inset);
  s.lineTo(w - r, inset);
  s.quadraticCurveTo(w, inset, w, inset + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(arch, h);
  s.bezierCurveTo(arch * 0.72, h, arch * 0.6, top, 0, top);
  s.bezierCurveTo(-arch * 0.6, top, -arch * 0.72, h, -arch, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, inset + r);
  s.quadraticCurveTo(-w, inset, -w + r, inset);
  return s;
}

/** A slab of the board's outline, so thick, its edges eased. */
function slab(inset: number, depth: number, ease: number): THREE.BufferGeometry {
  return cached(`lawn-sign|${inset}|${depth}`, () =>
    new THREE.ExtrudeGeometry(outline(inset + ease), {
      depth: depth - ease * 2,
      bevelThickness: ease,
      bevelSize: ease,
      bevelSegments: 2,
      curveSegments: 10,
    }).translate(0, 0, ease - depth / 2),
  );
}

/** The flat of the board's face, its paint spread over the whole board from side to side and foot to crown. */
function flat(): THREE.BufferGeometry {
  return cached('lawn-sign-face', () => {
    const shape = new THREE.ShapeGeometry(outline(FRAME), 10);
    const at = shape.getAttribute('position');
    const uv = shape.getAttribute('uv');
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / (HALF * 2) + 0.5, at.getY(i) / CROWN);
    return shape;
  });
}

/** The board's paint: the lotus in the arch, the name, and what the place is between two rules. */
function paint(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round((1024 * CROWN) / (HALF * 2));
  const ctx = must(c.getContext('2d'), '2D canvas');
  /** So many meters of the board, in pixels. */
  const px = (m: number) => (m * 1024) / (HALF * 2);
  /** How far down the canvas a height on the board is, in pixels. */
  const down = (m: number) => c.height - px(m);
  ctx.fillStyle = '#fff8e8';
  ctx.fillRect(0, 0, c.width, c.height);
  // a lotus: petals fanned about one foot, the middle one last and so in front
  for (const [turn, color] of [
    [-1.15, '#7fcfc6'],
    [1.15, '#7fcfc6'],
    [-0.6, '#4dbab1'],
    [0.6, '#4dbab1'],
    [0, '#e0a83a'],
  ] as const) {
    ctx.save();
    ctx.translate(512, down(0.75));
    ctx.rotate(turn);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(px(0.12), px(-0.13), 0, px(-0.26));
    ctx.quadraticCurveTo(px(-0.12), px(-0.13), 0, 0);
    ctx.fill();
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2f4858';
  ctx.font = `700 ${px(0.31)}px Fredoka, "Arial Rounded MT Bold", sans-serif`;
  ctx.fillText(`${TITLE_LINES[0]} ${TITLE_LINES[1]}`.toUpperCase(), 512, down(0.52), px(2.2));
  ctx.fillStyle = '#23857f';
  ctx.font = `600 ${px(0.2)}px Fredoka, "Arial Rounded MT Bold", sans-serif`;
  ctx.fillText(TITLE_LINES[2].toUpperCase().split('').join('\u200a'), 512, down(0.23));
  ctx.fillStyle = '#e0a83a';
  for (const side of [-1, 1]) ctx.fillRect(512 + px(side * 0.92) - px(0.24), down(0.25), px(0.48), px(0.03));
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  // the camera sees the board from high above it, so its paint is squeezed far more one way than the other
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
}

/** The board's back: five bare planks laid across, each a little lighter or darker, with its grain and a knot or two. */
function planks(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = must(c.getContext('2d'), '2D canvas');
  const tall = c.height / 5;
  for (let i = 0; i < 5; i++) {
    const top = i * tall;
    ctx.fillStyle = ['#cda673', '#c1976a', '#d2ad7c', '#c69d69', '#bd9362'][i] ?? '#cda673';
    ctx.fillRect(0, top, c.width, tall);
    ctx.fillStyle = 'rgba(122, 82, 44, 0.22)';
    for (let k = 0; k < 9; k++) {
      const from = hash(i, k) * 380;
      ctx.fillRect(from, top + 5 + hash(k, i + 7) * (tall - 10), 60 + hash(i + 3, k) * 220, 1.6);
    }
    ctx.fillStyle = 'rgba(104, 66, 34, 0.55)';
    ctx.beginPath();
    ctx.ellipse(60 + hash(i, 40) * 390, top + tall * 0.5, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(74, 46, 24, 0.75)';
    ctx.fillRect(0, top + tall - 3, c.width, 3);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
}

/**
 * What is planted round each post, from its foot: how far out from the board, how far toward the street, how big and
 * which green. Most of it is to the sides and behind, as the pavement runs close by in front.
 */
const PLANTS = [
  [0.23, -0.07, 0.17, 0x4f9a4e],
  [-0.25, -0.04, 0.21, 0x3f8453],
  [0.02, -0.25, 0.2, 0x6fb052],
  [-0.5, -0.07, 0.15, 0x6fb052],
  [-0.02, 0.1, 0.11, 0x8abf5c],
] as const;
const FLOWERS = [0xf6a6bb, 0xfff1d0, 0xf5c24b, 0xf07f6a] as const;

/** The shrubs round both posts, with flowers on them wherever it does not snow. */
function planting(snow: boolean): THREE.Object3D[] {
  const shrubs: Copy[] = [];
  const blooms: Copy[] = [];
  for (const side of [-1, 1])
    PLANTS.forEach(([out, z, r, green], i) => {
      const x = side * (SIGN_LEG + out);
      shrubs.push({
        x,
        y: 0.06 + r * 0.7,
        z,
        sx: r,
        sy: r * 1.05,
        sz: r,
        ry: i * 1.7 + side,
        color: snow ? 0x5c8a78 : green,
      });
      if (snow || i % 2 === 0) return;
      for (let f = 0; f < 6; f++) {
        const a = f * 1.05 + i;
        blooms.push({
          x: x + Math.cos(a) * r * 0.75,
          y: 0.06 + r * (1.25 + 0.3 * hash(f, i)),
          z: z + Math.sin(a) * r * 0.75,
          sx: 0.034,
          color: FLOWERS[(f + i + (side > 0 ? 1 : 0)) % FLOWERS.length] ?? FLOWERS[0],
        });
      }
    });
  const beds = [copies(fancy() ? crownOf(9, 7, 11) : blob(1), SHRUB, shrubs)];
  if (blooms.length) beds.push(copies(sph(1, 5), BLOSSOM, blooms, false));
  for (const bed of beds) bed.name = 'sign-planting';
  return beds;
}

/** Build the sign, its middle at the origin and its painted face toward +z, the street. */
export function buildLawnSign(setting: keyof typeof SETTINGS): THREE.Group {
  const g = new THREE.Group();
  const wood = mat(WOOD_DARK);
  const raw = mat(RAW_WOOD, 0.75);
  const snow = setting === 'mountain';
  put(g, slab(0, 0.13, 0.02), mat(TEAL, 0.5), 0, FOOT, 0);
  const front = put(g, flat(), paint(), 0, FOOT, 0.068);
  front.name = 'sign-front';
  const back = put(g, flat(), planks(), 0, FOOT, -0.068);
  back.name = 'sign-back';
  back.rotation.y = Math.PI;
  front.castShadow = back.castShadow = false;
  // the two battens the planks are nailed to
  for (const x of [-0.75, 0.75]) put(g, bevel(0.11, 0.64, 0.05, 0.01), raw, x, FOOT + SHOULDER / 2, -0.085);
  const tall = FOOT + SHOULDER + 0.06;
  for (const x of [-SIGN_LEG, SIGN_LEG]) {
    // a bed edged in stone, longer along the board than across it
    for (const [r, h, color] of [
      [0.27, 0.06, STONE],
      [0.23, 0.085, snow ? 0xeaf1f6 : 0x6a4d37],
    ] as const) {
      const bed = put(g, cyl(r, r, h, 24), mat(color, 0.78), x - Math.sign(x) * 0.13, h / 2, -0.07);
      bed.scale.x = 1.7;
      bed.castShadow = false;
    }
    put(g, soft(POST, tall, POST), wood, x, tall / 2, 0);
    put(g, soft(POST + 0.07, 0.05, POST + 0.07), mat(TEAL, 0.5), x, tall + 0.02, 0);
    put(g, sph(0.07, 14), mat(GOLD, 0.4), x, tall + 0.095, 0);
    // two iron brackets a side, from the post into the edge of the board
    for (const y of [FOOT + 0.2, FOOT + SHOULDER - 0.2])
      put(g, bevel(GAP + 0.06, 0.07, 0.07, 0.012), mat(IRON, 0.5), Math.sign(x) * (HALF + GAP / 2), y, 0);
  }
  mergeStill(g);
  g.add(...planting(snow));
  return g;
}
