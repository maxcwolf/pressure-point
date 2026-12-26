// The sign on the front lawn stands clear of the building's front wall and of the pavement, for every center, and
// reads from behind as well as from the street.
import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';

import { CENTERS, SIDEWALK_Y } from '../../src/core/data';
import { doorstep, footprintOf } from '../../src/core/footprint';
import { must } from '../../src/core/util';
import { CameraRig } from '../../src/render/camera';
import { buildSign } from '../../src/render/scenery';
import { OUTER_T } from '../../src/render/shared';
import { alongSign, SIGN_HALF, SIGN_LEG, SIGN_TOP, signSpot } from '../../src/render/sign';

describe('the sign out front', () => {
  for (const center of Object.values(CENTERS)) {
    it(`stands clear of the wall and the pavement at ${center.name}`, () => {
      const spot = signSpot(footprintOf(center.plot));
      // the outside face of the front wall, and the near edge of the pavement
      const wall = center.plot.y1 + 1 + OUTER_T;
      for (const d of [-SIGN_HALF, -SIGN_LEG, SIGN_LEG, SIGN_HALF]) {
        const [, z] = alongSign(spot, d);
        expect(z, `${d} along the sign`).toBeGreaterThan(wall + 0.15);
        expect(z, `${d} along the sign`).toBeLessThan(SIDEWALK_Y - 0.1);
      }
    });
  }
});

/** Does nothing, for every call the sign makes to draw on its canvas. */
const nothing = () => undefined;
/** A 2D context whose every method does nothing. */
const context = new Proxy(
  {},
  {
    /** Whatever is asked for is a method that does nothing. */
    get: () => nothing,
  },
);
/** A canvas that draws nothing. */
function canvas() {
  return {
    /** The one context it has. */
    getContext: () => context,
  };
}

/** The parts of a sign that wear its paint. */
function paintedFaces(sign: THREE.Object3D): THREE.Mesh[] {
  const faces: THREE.Mesh[] = [];
  sign.traverse((o) => {
    if (o instanceof THREE.Mesh && (o.material as THREE.MeshStandardMaterial).map instanceof THREE.CanvasTexture)
      faces.push(o);
  });
  return faces;
}

describe("the sign's back", () => {
  // the sign is printed on a canvas, which Node has not got: one that draws nothing will do
  beforeAll(() => {
    Object.assign(globalThis, { document: { createElement: canvas } });
  });

  it('is printed like its front, not left plain, so the sign reads when the camera looks from the north', () => {
    const faces = paintedFaces(buildSign(footprintOf(CENTERS.willow.plot)));
    expect(faces).toHaveLength(1);
    const normals = must(faces[0], 'the painted faces').geometry.getAttribute('normal');
    const ways = new Set(Array.from({ length: normals.count }, (_, i) => Math.round(normals.getZ(i))));
    expect([...ways].sort()).toEqual([-1, 1]);
  });

  it('hangs between its posts, which stand clear of the board on either side', () => {
    const sign = buildSign(footprintOf(CENTERS.willow.plot));
    sign.position.set(0, 0, 0);
    sign.rotation.set(0, 0, 0);
    const paint = new THREE.Box3();
    for (const face of paintedFaces(sign)) paint.expandByObject(face);
    const all = new THREE.Box3().setFromObject(sign);
    expect(paint.max.x).toBeLessThan(SIGN_LEG - 0.1);
    expect(paint.min.x).toBeGreaterThan(-SIGN_LEG + 0.1);
    expect(all.max.x).toBeLessThanOrEqual(SIGN_HALF + 1e-6);
    expect(all.max.y).toBeLessThanOrEqual(SIGN_TOP + 1e-3);
  });
});

describe('the sign, from the camera', () => {
  // It used to stand back by the front wall, and at the default camera its board hid the front tile of the room by
  // the door and the people in it.
  it('leaves the room by the door in sight over its board, hiding at most a sliver along the front wall', () => {
    const rig = new CameraRig(footprintOf(CENTERS.willow.plot));
    rig.update(1 / 60);
    // the way the camera looks, and how far across the ground a point a meter up hides what is behind it
    const look = rig.target.clone().sub(rig.camera.position).normalize();
    const reach = Math.hypot(look.x, look.z) / -look.y;
    const north = (reach * -look.z) / Math.hypot(look.x, look.z);
    for (const center of Object.values(CENTERS)) {
      const fp = footprintOf(center.plot);
      // the inside of the front wall, where the rooms by the door begin
      const inside = doorstep(fp);
      for (const d of [-SIGN_HALF, 0, SIGN_HALF]) {
        const [, z] = alongSign(signSpot(fp), d);
        expect(z - SIGN_TOP * north, `${center.name}, ${d} along the sign`).toBeGreaterThan(inside - 0.3);
      }
    }
  });
});
