// The Salt Lamp model.

import * as THREE from 'three';

import { cached, mat, put, WOOD_DARK } from '../parts';
import { lathe } from './craft';
import { idle } from './idle';

/** Build the Salt Lamp model: a lump of rose salt, lit from inside, on a turned base. */
export function buildSaltLamp(g: THREE.Group) {
  put(
    g,
    lathe('salt-base', [
      [0, 0],
      [0.2, 0],
      [0.215, 0.03],
      [0.17, 0.055],
      [0.2, 0.085],
      [0.18, 0.1],
      [0.0, 0.1],
    ]),
    mat(WOOD_DARK, 0.4),
  );
  const crystal = cached('salt-crystal', () => {
    const rock = new THREE.IcosahedronGeometry(0.24, 2).toNonIndexed();
    const p = rock.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + 0.13 * Math.sin(v.x * 21 + 1) * Math.sin(v.y * 17) + 0.08 * Math.sin(v.z * 31 + v.x * 13);
      v.multiplyScalar(k);
      p.setXYZ(i, v.x * 0.84, v.y * 1.3 * (v.y > 0 ? 1.06 : 0.92), v.z * 0.84);
    }
    rock.computeVertexNormals();
    return rock;
  });
  // deep orange, so its light is orange however bright it burns
  const salt = put(g, crystal, idle(mat(0xee4606, 0.45, 0.85), { kind: 'breathe', by: 0.35, pace: 0.9 }), 0, 0.36, 0);
  salt.castShadow = false;
}
