// The center's name on its front lawn: a painted board with an arched top, framed, and hung on brackets between two
// square posts that stand outside it, each on a stone footing.

import * as THREE from 'three';

import { TITLE_LINES } from '../../core/data';
import { must } from '../../core/util';
import { SIGN_LEG, SIGN_TOP } from '../sign';
import { mergeStill } from './merge';
import { bevel, cached, mat, put, soft, sph, WOOD_DARK } from './parts';

const TEAL = 0x2fa8a0;
const GOLD = 0xe0a83a;
const STONE = 0xb9b2a6;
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

/** Build the sign, its middle at the origin and its two faces, painted alike, looking either way along z. */
export function buildLawnSign(): THREE.Group {
  const g = new THREE.Group();
  const wood = mat(WOOD_DARK);
  put(g, slab(0, 0.13, 0.02), mat(TEAL, 0.5), 0, FOOT, 0);
  const face = paint();
  for (const back of [false, true]) {
    const side = put(g, flat(), face, 0, FOOT, back ? -0.068 : 0.068);
    if (back) side.rotation.y = Math.PI;
    side.castShadow = false;
  }
  const tall = FOOT + SHOULDER + 0.06;
  for (const x of [-SIGN_LEG, SIGN_LEG]) {
    put(g, soft(POST * 2, 0.16, POST * 2), mat(STONE, 0.75), x, 0.08, 0);
    put(g, soft(POST, tall, POST), wood, x, tall / 2, 0);
    put(g, soft(POST + 0.07, 0.05, POST + 0.07), mat(TEAL, 0.5), x, tall + 0.02, 0);
    put(g, sph(0.07, 14), mat(GOLD, 0.4), x, tall + 0.095, 0);
    // two iron brackets a side, from the post into the edge of the board
    for (const y of [FOOT + 0.2, FOOT + SHOULDER - 0.2])
      put(g, bevel(GAP + 0.06, 0.07, 0.07, 0.012), mat(IRON, 0.5), Math.sign(x) * (HALF + GAP / 2), y, 0);
  }
  mergeStill(g);
  return g;
}
