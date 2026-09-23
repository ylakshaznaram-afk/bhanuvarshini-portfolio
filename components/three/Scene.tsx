'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';

import { cn } from '@/lib/utils';
import type { GlobeSkill } from './SkillsGlobe';

/**
 * WebGL contexts cannot be server-rendered, and a driver failure should degrade
 * to the CSS gradient rather than blanking the page, so every 3D scene is
 * loaded lazily and wrapped in this boundary.
 */
class WebGLBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[3d] scene failed to initialise, falling back', error);
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const gradientFallback = (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(34,211,238,0.2),transparent_58%)]"
  />
);

const NeuralNetworkCanvas = dynamic(() => import('./NeuralNetworkCanvas'), {
  ssr: false,
  loading: () => gradientFallback,
});

const ParticleField = dynamic(() => import('./ParticleField'), { ssr: false });

const LatentField = dynamic(() => import('./LatentField'), { ssr: false });

const MorphField = dynamic(() => import('./MorphField'), { ssr: false });

const AgentSwarm = dynamic(() => import('./AgentSwarm'), { ssr: false });

const SpaceBackground = dynamic(() => import('./space/SpaceBackground'), { ssr: false });

const RetrievalSpace = dynamic(() => import('./RetrievalSpace'), { ssr: false });

const InferenceCore = dynamic(() => import('./InferenceCore'), {
  ssr: false,
  loading: () => <div className="h-full w-full" />,
});

const AgentSynapseField = dynamic(() => import('./AgentSynapseField'), {
  ssr: false,
  loading: () => <div className="h-full w-full" />,
});

const ProjectVisual = dynamic(() => import('./ProjectVisual'), {
  ssr: false,
  loading: () => <div className="h-full w-full" />,
});

const SkillsGlobe = dynamic(() => import('./SkillsGlobe'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[360px] items-center justify-center">
      <div className="h-40 w-40 animate-pulse rounded-full border border-neural-cyan/20 bg-neural-cyan/5" />
    </div>
  ),
});

const lightFallback = (
  <div
    aria-hidden
    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(31,77,61,0.1),transparent_58%)]"
  />
);

export function NeuralScene(props: React.ComponentProps<typeof NeuralNetworkCanvas>) {
  return (
    <WebGLBoundary fallback={props.variant === 'light' ? lightFallback : gradientFallback}>
      <NeuralNetworkCanvas {...props} />
    </WebGLBoundary>
  );
}

export function RetrievalSpaceScene(
  props: React.ComponentProps<typeof RetrievalSpace>,
) {
  return (
    <WebGLBoundary fallback={gradientFallback}>
      <RetrievalSpace {...props} />
    </WebGLBoundary>
  );
}

export function SpaceBackgroundScene(
  props: React.ComponentProps<typeof SpaceBackground>,
) {
  return (
    <WebGLBoundary fallback={props.variant === 'light' ? lightFallback : gradientFallback}>
      <SpaceBackground {...props} />
    </WebGLBoundary>
  );
}

export function AgentSwarmScene(props: React.ComponentProps<typeof AgentSwarm>) {
  return (
    <WebGLBoundary fallback={gradientFallback}>
      <AgentSwarm {...props} />
    </WebGLBoundary>
  );
}

export function MorphFieldScene(props: React.ComponentProps<typeof MorphField>) {
  return (
    <WebGLBoundary fallback={props.variant === 'light' ? lightFallback : gradientFallback}>
      <MorphField {...props} />
    </WebGLBoundary>
  );
}

export function LatentFieldScene(props: React.ComponentProps<typeof LatentField>) {
  return (
    <WebGLBoundary fallback={props.variant === 'light' ? lightFallback : gradientFallback}>
      <LatentField {...props} />
    </WebGLBoundary>
  );
}

export function ParticleScene(props: React.ComponentProps<typeof ParticleField>) {
  return (
    <WebGLBoundary fallback={null}>
      <ParticleField {...props} />
    </WebGLBoundary>
  );
}

export function InferenceCoreScene(props: React.ComponentProps<typeof InferenceCore>) {
  return (
    <WebGLBoundary fallback={null}>
      <InferenceCore {...props} />
    </WebGLBoundary>
  );
}

export function AgentSynapseScene(props: React.ComponentProps<typeof AgentSynapseField>) {
  return (
    <WebGLBoundary fallback={null}>
      <AgentSynapseField {...props} />
    </WebGLBoundary>
  );
}

export function ProjectVisualScene(props: React.ComponentProps<typeof ProjectVisual>) {
  return (
    <WebGLBoundary fallback={null}>
      <ProjectVisual {...props} />
    </WebGLBoundary>
  );
}

export function SkillsGlobeScene({
  skills,
  className,
  variant = 'dark',
  radius,
}: {
  skills: GlobeSkill[];
  className?: string;
  variant?: 'dark' | 'light';
  radius?: number;
}) {
  return (
    <WebGLBoundary
      fallback={
        <div className={cn('flex flex-wrap justify-center gap-2 p-8', className)}>
          {skills.map((skill) => (
            <span
              key={skill.name}
              className={cn(
                'rounded-full border px-3 py-1.5 text-[13px]',
                variant === 'light'
                  ? 'border-[rgba(17,26,22,0.18)] text-[#111a16]'
                  : 'border-white/12 bg-white/[0.04] text-slate-300',
              )}
            >
              {skill.name}
            </span>
          ))}
        </div>
      }
    >
      <SkillsGlobe skills={skills} className={className} variant={variant} radius={radius} />
    </WebGLBoundary>
  );
}
