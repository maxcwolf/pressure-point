// What some rooms' floors are made of, drawn Full: boards with a seam between them and a grain of their own, short
// boards laid herringbone, carpet, small glazed tiles. The floor's painted texture still gives the color; a small
// picture beside it, one spot a tile, says what each tile is made of, how strongly it shows and which way its boards
// run, and the floor's shader draws the rest at whatever size it is seen, so nothing blurs close up. The rooms left out
// of `SURFACES`, the halls and any floor the player has chosen are painted as they always were, as every floor is drawn
// Plain.

import * as THREE from 'three';

import type { RoomType } from '../core/data';
import type { Sim } from '../core/sim/sim';
import type { Room } from '../core/state/types';
import { fancy } from './fx';

/** What a floor can be made of, by the number the shader knows it by. */
const MADE_OF = { boards: 1, herringbone: 2, tiles: 3, carpet: 4 } as const;

/** Half the shader's full strength, so a floor sits quietly under the furniture. */
const SOFT = 0.5;

/** What each kind of room's own floor is made of and how strongly it shows. A kind left out keeps its painted floor. */
const SURFACES: Partial<Record<RoomType, readonly [made: keyof typeof MADE_OF, strength: number]>> = {
  massage: ['boards', SOFT],
  qigong: ['boards', SOFT],
  lodge: ['boards', SOFT],
  staffroom: ['boards', SOFT],
  kneader: ['boards', SOFT],
  alphorn: ['boards', SOFT],
  cider: ['boards', SOFT],
  acupuncture: ['herringbone', SOFT],
  sound: ['herringbone', SOFT],
  consult: ['carpet', SOFT],
  recovery: ['carpet', 1],
  aurawash: ['tiles', SOFT],
};

/** What a room's floor is made of as it is drawn now, or undefined if it is painted: chosen, left as it was, or Plain. */
export const surfaceOfRoom = (room: Pick<Room, 'type' | 'floor'>) =>
  fancy() && (room.floor ?? 'standard') === 'standard' ? SURFACES[room.type] : undefined;

const PARS = /* glsl */ `
uniform sampler2D surfaceMap;
uniform vec2 lotSize;
vec3 surfaceUp = vec3( 0.0, 1.0, 0.0 );
float surfaceHash( vec2 p ) {
  p = fract( p * vec2( 234.34, 435.345 ) );
  p += dot( p, p + 34.23 );
  return fract( p.x * p.y );
}
float surfaceNoise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix(
    mix( surfaceHash( i ), surfaceHash( i + vec2( 1, 0 ) ), f.x ),
    mix( surfaceHash( i + vec2( 0, 1 ) ), surfaceHash( i + vec2( 1, 1 ) ), f.x ), f.y );
}
float surfaceClouds( vec2 p ) {
  return surfaceNoise( p ) * 0.55 + surfaceNoise( p * 2.1 + 3.7 ) * 0.3 + surfaceNoise( p * 4.3 + 9.1 ) * 0.15;
}
/** How far into a seam a spot is, 0 to 1, between cells this big seen at this many tiles a pixel, and its lean there. */
float surfaceSeam( vec2 at, vec2 cell, float width, float blur, out vec2 lean ) {
  vec2 from = fract( at / cell ) - 0.5;
  vec2 k = 1.0 - smoothstep( vec2( width ), vec2( width + blur + 0.018 ), ( 0.5 - abs( from ) ) * cell );
  lean = k * sign( from );
  return max( k.x, k.y ) * min( 1.0, width * 5.0 / max( blur, 0.0001 ) + 0.25 );
}
`;

const COLOR = /* glsl */ `
{
  vec2 at = vec2( vMapUv.x, 1.0 - vMapUv.y ) * lotSize;
  vec4 made = texture2D( surfaceMap, vMapUv );
  int kind = int( made.r * 255.0 + 0.5 );
  // taken from the floor's own place, which has no jumps in it, as a board's does at its edges
  float blur = max( fwidth( at.x ), fwidth( at.y ) );
  // the finest grain fades out from afar, where it would only shimmer
  float near = 1.0 - smoothstep( 0.012, 0.05, blur );
  vec2 lean = vec2( 0.0 );
  vec3 shade = vec3( 1.0 );
  if ( kind == ${MADE_OF.boards} || kind == ${MADE_OF.herringbone} ) {
    vec2 run = at;
    vec2 board = vec2( 1.7, 0.25 );
    bool turned = made.b > 0.5;
    if ( kind == ${MADE_OF.herringbone} ) {
      // each board three cells long, lying one way or the other by which diagonal its cell is on
      board = vec2( 0.6, 0.2 );
      vec2 r = vec2( at.x + at.y, at.x - at.y ) * 0.7071 / board.y;
      vec2 c = floor( r );
      float k = mod( c.x - c.y, 6.0 );
      turned = k >= 3.0;
      vec2 start = turned ? vec2( c.x, c.y - 5.0 + k ) : vec2( c.x - k, c.y );
      run = r - start;
      run = ( turned ? run.yx : run ) * board.y + board * start;
    } else {
      // laid end to end along the room, each row starting somewhere else
      if ( turned ) run = at.yx;
      run.x += surfaceHash( vec2( floor( run.y / board.y ), 7.0 ) ) * board.x;
    }
    vec2 which = floor( run / board );
    float own = surfaceHash( which.yx + 11.0 );
    vec2 g = vec2( run.x * 1.4, run.y * 17.0 ) + own * 50.0;
    float grain = surfaceClouds( g + surfaceNoise( g * 0.35 ) * 1.4 );
    float wander = surfaceNoise( vec2( run.x * 1.1, run.y * 3.0 ) + own * 30.0 ) * 7.0;
    float ring = sin( run.y * 26.0 + wander ) * 0.5 + 0.5;
    shade *= 0.84 + own * 0.24 + ( ( grain - 0.5 ) * 0.26 - ring * 0.05 ) * near;
    shade *= mix( vec3( 1.05, 0.99, 0.9 ), vec3( 0.97, 0.95, 0.98 ), surfaceHash( which + 4.0 ) );
    shade *= 1.0 - surfaceSeam( run, board, 0.006, blur, lean ) * 0.42;
    if ( turned ) lean = lean.yx;
    if ( kind == ${MADE_OF.herringbone} ) lean = vec2( lean.x + lean.y, lean.x - lean.y ) * 0.7071;
  } else if ( kind == ${MADE_OF.tiles} ) {
    // four to a tile of the floor, each set at a hair of its own angle, with pale grout
    vec2 cell = floor( at * 2.0 );
    float own = surfaceHash( cell );
    shade *= 0.95 + own * 0.1;
    shade *= mix( vec3( 1.0 ), vec3( 1.12, 1.1, 1.06 ), surfaceSeam( at, vec2( 0.5 ), 0.014, blur, lean ) );
    lean = lean * 1.2 + ( vec2( own, surfaceHash( cell + 9.0 ) ) - 0.5 ) * 0.05;
  } else if ( kind == ${MADE_OF.carpet} ) {
    // a soft pile that catches the light in patches, as if brushed
    shade *= 0.93 + ( surfaceNoise( at * 58.0 ) - 0.5 ) * 0.2 * near + ( surfaceClouds( at * 2.3 ) - 0.5 ) * 0.17;
    lean = ( vec2( surfaceNoise( at * 41.0 ), surfaceNoise( at * 41.0 + 20.0 ) ) - 0.5 ) * 0.5 * near;
  }
  diffuseColor.rgb *= mix( vec3( 1.0 ), shade, made.g );
  surfaceUp = normalize( vec3( - lean.x * 0.34 * made.g, 1.0, - lean.y * 0.34 * made.g ) );
}
`;

/** Where the code goes in three.js's shader for a lit surface, each followed by what is put there. */
const PATCHES: readonly (readonly [string, string])[] = [
  ['#include <common>', PARS],
  ['#include <map_fragment>', COLOR],
  ['#include <normal_fragment_maps>', 'normal = normalize( ( viewMatrix * vec4( surfaceUp, 0.0 ) ).xyz );'],
];

/** A lit surface's shader with the floors' surfaces in it, or null if three.js's has changed. */
export function surfaceShader(shader: string): string | null {
  if (!PATCHES.every(([at]) => shader.includes(at))) return null;
  return PATCHES.reduce((code, [at, put]) => code.replace(at, () => `${at}\n${put}`), shader);
}

/** The picture of what each tile of a lot's floor is made of, and the shader that draws it. */
export class FloorSurface {
  /** A spot for each tile, from the lot's near edge: what it is made of, how strongly, and which way its boards run. */
  readonly data: Uint8Array<ArrayBuffer>;
  private map: THREE.DataTexture;

  constructor(private sim: Sim) {
    const { w, h } = sim.world;
    this.data = new Uint8Array(w * h * 4);
    this.map = new THREE.DataTexture(this.data, w, h);
  }

  /** Teach the floor's material its surfaces, for as long as the scene is drawn Full. */
  dress(material: THREE.MeshStandardMaterial) {
    const plain = material.customProgramCacheKey();
    /** Draw the surfaces over the painted floor's color. */
    material.onBeforeCompile = (shader) => {
      const code = fancy() ? surfaceShader(shader.fragmentShader) : null;
      if (!code) return;
      shader.uniforms.surfaceMap = { value: this.map };
      shader.uniforms.lotSize = { value: new THREE.Vector2(this.sim.world.w, this.sim.world.h) };
      shader.fragmentShader = code;
    };
    /** Drawn Plain it is three.js's own program. */
    material.customProgramCacheKey = () => (fancy() ? 'floor-surface' : plain);
  }

  /** Note what every tile is made of, as the floor is painted. */
  note() {
    const { data, map } = this;
    const { world } = this.sim;
    data.fill(0);
    for (const room of this.sim.s.rooms) {
      const surface = surfaceOfRoom(room);
      if (!surface) continue;
      const [made, strength] = surface;
      // boards run the long way of the room
      const spot = [MADE_OF[made], Math.round(strength * 255), room.h > room.w ? 255 : 0, 255];
      for (let y = room.y; y < room.y + room.h; y++)
        for (let x = room.x; x < room.x + room.w; x++) data.set(spot, ((world.h - 1 - y) * world.w + x) * 4);
    }
    map.needsUpdate = true;
  }
}
