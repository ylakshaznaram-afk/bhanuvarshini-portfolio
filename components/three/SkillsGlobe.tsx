'use client';

import * as React from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

import { cn } from '@/lib/utils';
import {
  useCanvasMeasureKick,
  usePointerTracking,
  usePrefersReducedMotion,
  viewportPointer,
} from './pointer';

const INK_CHIP =
  'border-[rgba(17,26,22,0.18)] bg-[rgba(242,241,236,0.92)] text-[#111a16] shadow-[0_1px_2px_rgba(17,26,22,0.06)]';

const ACCENTS: Record<string, string> = {
  cyan: 'border-neural-cyan/45 text-cyan-200 shadow-[0_0_22px_-6px_rgba(34,211,238,0.9)]',
  violet: 'border-neural-violet/45 text-violet-200 shadow-[0_0_22px_-6px_rgba(139,92,246,0.9)]',
  fuchsia: 'border-neural-fuchsia/45 text-fuchsia-200 shadow-[0_0_22px_-6px_rgba(232,121,249,0.9)]',
  mint: 'border-neural-mint/45 text-teal-200 shadow-[0_0_22px_-6px_rgba(94,234,212,0.9)]',
};

export interface GlobeSkill {
  name: string;
  accent: string;
}

function OrbitingTags({
  skills,
  radius,
  onHover,
  onPin,
  pinned,
  light,
}: {
  skills: GlobeSkill[];
  radius: number;
  onHover: (name: string | null) => void;
  /** Clicking a tag pins it, so its name stays readable. */
  onPin: (name: string) => void;
  pinned: string | null;
  light: boolean;
}) {
  const groupRef = React.useRef<THREE.Group>(null);
  const labelRefs = React.useRef<Array<HTMLDivElement | null>>([]);
  const worldPosition = React.useMemo(() => new THREE.Vector3(), []);

  const placements = React.useMemo(() => {
    const golden = Math.PI * (3 - Math.sqrt(5));
    return skills.map((skill, index) => {
      const y = 1 - (index / Math.max(1, skills.length - 1)) * 2;
      const ring = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * index;
      return {
        skill,
        position: new THREE.Vector3(
          Math.cos(theta) * ring * radius,
          y * radius,
          Math.sin(theta) * ring * radius,
        ),
      };
    });
  }, [skills, radius]);

  useFrame((_state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    group.rotation.y += delta * 0.16;
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, viewportPointer.y * 0.3, 0.04);

    // Fade and stack labels by depth so the far side of the sphere recedes
    // instead of colliding with the tags facing the viewer.
    group.updateWorldMatrix(true, false);
    for (let i = 0; i < placements.length; i += 1) {
      const element = labelRefs.current[i];
      if (!element) continue;
      worldPosition.copy(placements[i].position).applyMatrix4(group.matrixWorld);
      const depth = THREE.MathUtils.clamp(worldPosition.z / radius, -1, 1);
      const t = (depth + 1) / 2;
      element.style.opacity = (0.12 + t * 0.88).toFixed(3);
      element.style.zIndex = String(Math.round(t * 100));
      element.style.filter = depth < -0.15 ? `blur(${((-depth - 0.15) * 2).toFixed(2)}px)` : 'none';
    }
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <sphereGeometry args={[radius * 0.94, 32, 32]} />
        <meshBasicMaterial
          color={light ? '#e9e8e1' : '#0b1220'}
          transparent
          opacity={light ? 0.5 : 0.28}
          depthWrite={false}
        />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[radius * 0.96, 1]} />
        <meshBasicMaterial
          color={light ? '#111a16' : '#22d3ee'}
          wireframe
          transparent
          opacity={light ? 0.1 : 0.12}
          toneMapped={false}
        />
      </mesh>
      {placements.map(({ skill, position }, index) => (
        <Html
          key={skill.name}
          position={position}
          center
          distanceFactor={9}
          zIndexRange={[100, 0]}
          occlude={false}
        >
          <div
            ref={(node) => {
              labelRefs.current[index] = node;
            }}
            className="will-change-[opacity,filter]"
          >
            <button
              type="button"
              onClick={() => onPin(skill.name)}
              onMouseEnter={() => onHover(skill.name)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(skill.name)}
              onBlur={() => onHover(null)}
              aria-pressed={pinned === skill.name}
              className={cn(
                'whitespace-nowrap rounded-full border px-3 py-1.5 text-[13px] font-medium transition-transform duration-200',
                'hover:scale-110 focus-visible:scale-110 focus-visible:outline-none',
                pinned === skill.name && 'scale-110 ring-2 ring-[var(--accent)]',
                light
                  ? INK_CHIP
                  : cn('bg-slate-950/80 backdrop-blur-md', ACCENTS[skill.accent] ?? ACCENTS.cyan),
              )}
            >
              {skill.name}
            </button>
          </div>
        </Html>
      ))}
    </group>
  );
}

export interface SkillsGlobeProps {
  skills: GlobeSkill[];
  className?: string;
  radius?: number;
  variant?: 'dark' | 'light';
}

export default function SkillsGlobe({
  skills,
  className,
  radius = 4.2,
  variant = 'dark',
}: SkillsGlobeProps) {
  const light = variant === 'light';
  const [hovered, setHovered] = React.useState<string | null>(null);
  // Hover reveals a name, a click keeps it. Without this the tags were buttons
  // that did nothing at all on a touch screen, where there is no hover.
  const [pinned, setPinned] = React.useState<string | null>(null);
  const reduced = usePrefersReducedMotion();
  usePointerTracking();
  useCanvasMeasureKick();

  if (reduced || skills.length === 0) {
    return (
      <div className={cn('flex flex-wrap items-center justify-center gap-2 p-8', className)}>
        {skills.map((skill) => (
          <span
            key={skill.name}
            className={cn(
              'rounded-full border px-3 py-1.5 text-[13px]',
              light
                ? INK_CHIP
                : cn('bg-slate-950/70', ACCENTS[skill.accent] ?? ACCENTS.cyan),
            )}
          >
            {skill.name}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('relative flex flex-col', className)}>
      <Canvas
        className="min-h-0 flex-1"
        dpr={[1, 1.6]}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 0, 11.5], fov: 50 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <ambientLight intensity={0.6} />
        <OrbitingTags
          skills={skills}
          radius={radius}
          onHover={setHovered}
          onPin={(name) => setPinned((current) => (current === name ? null : name))}
          pinned={pinned}
          light={light}
        />
      </Canvas>
      <p
        aria-live="polite"
        className={cn(
          'pointer-events-none shrink-0 pb-4 pt-1 text-center font-mono text-[11px] uppercase tracking-[0.2em]',
          light ? 'text-[var(--ink-faint)]' : 'text-slate-500',
        )}
      >
        {hovered ?? pinned ?? 'Drag to rotate · tap a skill to pin it'}
      </p>
    </div>
  );
}
