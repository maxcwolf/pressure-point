// The shader side of the light indoors (`indoor-light.ts`): a patch to three.js's shared code for lit surfaces, put in
// once, before anything is drawn. three.js can hand every lit material a grid of light probes, a 3D texture and three
// vectors with it; the code that reads the grid is replaced with code that reads the light indoors instead. All of it is
// behind the define three.js sets only while the scene has a grid, so drawn Plain every material builds the program it
// always did. Should a newer three.js change the code the patch looks for, it leaves the code alone, says so once in a
// dev build, and the light indoors is left out.

import * as THREE from 'three';

/** Reading the light: what the texture and the vectors hold is set out in `LightField`. */
const PARS = /* glsl */ `
#ifdef USE_LIGHT_PROBES_GRID
uniform highp sampler3D probesSH;
uniform vec3 probesMin;
uniform vec3 probesMax;
uniform vec3 probesResolution;
#endif
`;

/**
 * The light where a surface is, worked out before any other falls on it. It is looked up a little way off the surface,
 * so a wall is lit by the room it faces rather than by both.
 */
const HERE = /* glsl */ `
#ifdef USE_LIGHT_PROBES_GRID
	vec3 indoorPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
	vec3 indoorNormal = normalize( ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xyz );
	vec2 indoorAt = ( indoorPos.xz + indoorNormal.xz * 0.38 ) / probesMax.xy;
	vec4 indoorBounce = texture( probesSH, vec3( indoorAt, 0.25 ) );
	vec3 indoorLamps = texture( probesSH, vec3( indoorAt, 0.75 ) ).rgb;
#endif
IncidentLight directLight;`;

/** The sun, dimmed indoors. */
const SUN = /* glsl */ `
#ifdef USE_LIGHT_PROBES_GRID
	directLight.color *= mix( 1.0, probesMax.z, indoorBounce.a );
#endif`;

/**
 * The sky dimmed indoors, and the light thrown back and the lamps' on top: the lamps' brightest about a meter up,
 * fading above and below, and none of it on top of the building's outer walls, which are outdoors.
 */
const AMBIENT = /* glsl */ `
#ifdef USE_LIGHT_PROBES_GRID
	irradiance *= mix( 1.0, probesResolution.x, indoorBounce.a );
	float lampRise = indoorPos.y - 0.95;
	lampRise /= lampRise > 0.0 ? 0.6 : 1.4;
	float lampHeight = 0.5 + 0.5 * exp( - lampRise * lampRise );
	lampHeight *= 1.0 - 0.9 * smoothstep( 1.8, 1.95, indoorPos.y ) * max( indoorNormal.y, 0.0 );
	irradiance += indoorBounce.rgb * probesMin.y * ( 0.82 + 0.18 * indoorNormal.y );
	irradiance += indoorLamps * probesMin.x * lampHeight * ( 0.85 + 0.15 * indoorNormal.y );
#endif`;

/** Where the patch goes in three.js's code: before any light, on the sun's, and in place of reading its own grid. */
const BEFORE = 'IncidentLight directLight;';
const ON_SUN = 'getDirectionalLightInfo( directionalLight, directLight );';
const GRID = /#ifdef USE_LIGHT_PROBES_GRID[\s\S]*?#endif/;

/** Three.js's code for the lights falling on a surface, patched to take the light indoors, or null if it has changed. */
export function indoorChunk(chunk: string): string | null {
  if (!chunk.includes(BEFORE) || !chunk.includes(ON_SUN) || !GRID.test(chunk)) return null;
  return chunk
    .replace(GRID, () => AMBIENT)
    .replace(BEFORE, () => HERE)
    .replace(ON_SUN, () => ON_SUN + SUN);
}

/** Whether the patch is in: unknown until first tried, then whether it found the code it looks for. */
let patched: boolean | null = null;

/** Patch three.js's code for the light indoors, the first time this is called. Returns whether the patch is in. */
export function lightIndoors(): boolean {
  if (patched !== null) return patched;
  const chunk = indoorChunk(THREE.ShaderChunk.lights_fragment_begin);
  patched = chunk !== null;
  if (chunk) {
    THREE.ShaderChunk.lights_fragment_begin = chunk;
    THREE.ShaderChunk.lightprobes_pars_fragment = PARS;
  } else if (import.meta.env.DEV)
    console.warn('The light indoors is off: three.js no longer has the code it patches (indoor-shaders.ts).');
  return patched;
}
