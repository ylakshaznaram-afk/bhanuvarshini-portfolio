'use client';

import * as React from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import { viewportPointer } from '../pointer';

/**
 * Camera choreography: cursor parallax and a continuous scroll travel.
 *
 * Both are damped rather than eased on a fixed duration, so the motion is
 * frame-rate independent and a fast flick of the mouse arrives as a lean rather
 * than a lurch. Scroll moves the camera forward through the volume for the
 * whole length of the page, which is what makes separate sections feel like
 * places in one space instead of separate backdrops.
 */
export function Rig({
  scroll,
  energy,
}: {
  scroll: React.MutableRefObject<number>;
  energy: React.MutableRefObject<number>;
}) {
  const { camera } = useThree();
  const target = React.useMemo(() => new THREE.Vector3(), []);

  useFrame((_state, delta) => {
    // A quick cursor earns a wider swing; a slow one keeps the frame calm.
    const reach = 1 + energy.current * 0.9;

    target.set(
      viewportPointer.x * 2.6 * reach,
      viewportPointer.y * 1.7 * reach,
      14 - scroll.current * 26,
    );

    camera.position.x = THREE.MathUtils.damp(camera.position.x, target.x, 1.8, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, target.y, 1.8, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, target.z, 1.3, delta);

    // Looking slightly against the cursor deepens the parallax without the
    // horizon appearing to tip.
    camera.lookAt(
      viewportPointer.x * -1.1,
      viewportPointer.y * -0.7,
      camera.position.z - 30,
    );
  });

  return null;
}
