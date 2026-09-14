'use client';

import * as React from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { createRandom } from '@/lib/random';
import { cn } from '@/lib/utils';
import {
  useCanvasMeasureKick,
  usePointerTracking,
  usePrefersReducedMotion,
  viewportPointer,
} from './pointer';

/** A soft radial sprite so every particle reads as a glow, not a hard square. */
function useGlowTexture() {
  return React.useMemo(() => {
    if (typeof document === 'undefined') return null;
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }, []);
}

function Particles({ count, spread, speed }: { count: number; spread: number; speed: number }) {
  const pointsRef = React.useRef<THREE.Points>(null);
  const texture = useGlowTexture();

  const { positions, colors, sizes, velocities } = React.useMemo(() => {
    const random = createRandom(0x9e3779b9 ^ count);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const siz = new Float32Array(count);
    const vel = new Float32Array(count);
    const palette = [
      new THREE.Color('#22d3ee'),
      new THREE.Color('#8b5cf6'),
      new THREE.Color('#e879f9'),
      new THREE.Color('#93c5fd'),
    ];
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (random() - 0.5) * spread;
      pos[i * 3 + 1] = (random() - 0.5) * spread * 0.62;
      pos[i * 3 + 2] = (random() - 0.5) * spread * 0.5;
      const color = palette[Math.floor(random() * palette.length)];
      col.set([color.r, color.g, color.b], i * 3);
      siz[i] = 0.04 + random() * 0.1;
      vel[i] = 0.2 + random() * 0.8;
    }
    return { positions: pos, colors: col, sizes: siz, velocities: vel };
  }, [count, spread]);

  useFrame((_state, delta) => {
    const points = pointsRef.current;
    if (!points) return;
    const attribute = points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const array = attribute.array as Float32Array;
    const limit = (spread * 0.62) / 2;

    for (let i = 0; i < count; i += 1) {
      array[i * 3 + 1] += delta * speed * velocities[i];
      if (array[i * 3 + 1] > limit) array[i * 3 + 1] = -limit;
    }
    attribute.needsUpdate = true;

    points.rotation.y += delta * 0.02;
    points.rotation.x = THREE.MathUtils.lerp(points.rotation.x, viewportPointer.y * 0.08, 0.03);
  });

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        <bufferAttribute attach="attributes-size" args={[sizes, 1]} />
      </bufferGeometry>
      <pointsMaterial
        vertexColors
        size={0.11}
        sizeAttenuation
        transparent
        opacity={0.75}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        {...(texture ? { map: texture, alphaMap: texture } : {})}
      />
    </points>
  );
}

export interface ParticleFieldProps {
  className?: string;
  count?: number;
  spread?: number;
  speed?: number;
}

export default function ParticleField({
  className,
  count = 420,
  spread = 26,
  speed = 0.55,
}: ParticleFieldProps) {
  const reduced = usePrefersReducedMotion();
  usePointerTracking();
  useCanvasMeasureKick();

  if (reduced) return null;

  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0', className)}>
      <Canvas
        dpr={[1, 1.6]}
        gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}
        camera={{ position: [0, 0, 12], fov: 58 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <Particles count={count} spread={spread} speed={speed} />
      </Canvas>
    </div>
  );
}
