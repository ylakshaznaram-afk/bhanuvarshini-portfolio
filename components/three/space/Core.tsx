'use client';

import * as React from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { activeFormation } from '../formation';
import { viewportPointer } from '../pointer';
import { usePortraitFactor } from './quality';

/**
 * The focal object: a shell lit only at its silhouette.
 *
 * A Fresnel term - how sharply the surface turns away from the viewer - drives
 * the opacity, so the sphere is nearly invisible face-on and bright at its rim.
 * That reads as a volume of energy rather than a lit ball, and it means the
 * object never puts a solid mass behind the text sitting over it.
 *
 * Deliberately pushed out to the lower right and set deep. The copy is centred,
 * so anything nearer the middle would sit behind the name rather than beside it.
 */

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uRim;
  uniform float uIntensity;
  uniform float uTime;

  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    // 1.0 at the silhouette, 0.0 facing the camera.
    float fresnel = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0), 2.4);

    // A slow band travelling the surface keeps the rim from being static.
    float sweep = 0.5 + 0.5 * sin(vNormal.y * 5.0 + uTime * 0.6);

    vec3 colour = mix(uColor, uRim, fresnel);
    float alpha = fresnel * uIntensity * (0.72 + sweep * 0.28);

    gl_FragColor = vec4(colour, alpha);
  }
`;

export function Core({
  accent,
  highlight,
  detail,
  scroll,
}: {
  accent: THREE.Color;
  highlight: THREE.Color;
  detail: boolean;
  scroll: React.MutableRefObject<number>;
}) {
  const groupRef = React.useRef<THREE.Group>(null);
  const innerRef = React.useRef<THREE.Mesh>(null);
  const portrait = usePortraitFactor();

  const uniforms = React.useMemo(
    () => ({
      uColor: { value: accent.clone().multiplyScalar(0.12) },
      uRim: { value: accent.clone().lerp(highlight, 0.3) },
      uIntensity: { value: 0.5 },
      uTime: { value: 0 },
    }),
    [accent, highlight],
  );

  const material = React.useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide,
      }),
    [uniforms],
  );

  React.useEffect(() => () => material.dispose(), [material]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const time = state.clock.elapsedTime;
    uniforms.uTime.value = time;

    // Its own slow spin, plus a lean towards the cursor.
    group.rotation.y += delta * 0.09;
    group.rotation.x = THREE.MathUtils.damp(
      group.rotation.x,
      -viewportPointer.y * 0.22,
      1.6,
      delta,
    );
    group.rotation.z = THREE.MathUtils.damp(
      group.rotation.z,
      viewportPointer.x * 0.14,
      1.6,
      delta,
    );

    // Scrolling pushes it back and lets it shrink away, so the page reads as
    // travelling past the object rather than the object following the page.
    const depth = scroll.current;
    group.position.z = THREE.MathUtils.damp(group.position.z, -8 - depth * 22, 1.4, delta);

    // Desktop: out to the right of the centred copy. On a phone that spot is
    // past the edge of the frame, so it is drawn in and dropped into the space
    // beneath the name, where the phone hero was otherwise empty.
    group.position.x = 10.6 * portrait;
    group.position.y = -2.4 - (1 - portrait) * 3.2;

    const scale = (1 - Math.min(0.45, depth * 0.5)) * (0.7 + 0.3 * portrait);
    group.scale.setScalar(THREE.MathUtils.damp(group.scale.x, scale, 1.4, delta));

    // The section shape the rest of the page already tracks nudges the rim
    // brightness, so the object acknowledges where the reader is.
    const lively = activeFormation.value === 'graph' || activeFormation.value === 'rings';
    uniforms.uIntensity.value = THREE.MathUtils.damp(
      uniforms.uIntensity.value,
      lively ? 0.62 : 0.46,
      1.2,
      delta,
    );

    if (innerRef.current) {
      innerRef.current.rotation.y -= delta * 0.16;
      innerRef.current.rotation.x += delta * 0.05;
    }
  });

  return (
    <group ref={groupRef} position={[10.6, -2.4, -15]}>
      <mesh material={material}>
        <icosahedronGeometry args={[3.4, 6]} />
      </mesh>

      {detail ? (
        <mesh ref={innerRef} material={material} scale={0.62}>
          <icosahedronGeometry args={[3.4, 2]} />
        </mesh>
      ) : null}
    </group>
  );
}
