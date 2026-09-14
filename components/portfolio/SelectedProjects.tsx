'use client';

import * as React from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Github } from 'lucide-react';

import { ProjectVisualScene } from '@/components/three/Scene';
import { VISUAL_CAPTIONS, resolveVisualKind } from '@/lib/project-visual';
import type { Project } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Reveal } from './motion-primitives';

/**
 * One project plate. Hovering tilts it toward the cursor in 3D and lifts the
 * text off the surface, so the rail feels physical rather than flat.
 */
function ProjectPlate({
  project,
  active,
  onSelect,
}: {
  project: Project;
  active: boolean;
  onSelect: () => void;
}) {
  const kind = React.useMemo(() => resolveVisualKind(project), [project]);
  const caption = VISUAL_CAPTIONS[kind];

  const reduced = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 200, damping: 20 });
  const rotateY = useSpring(rawY, { stiffness: 200, damping: 20 });

  const handleMove = (event: React.MouseEvent<HTMLElement>) => {
    if (reduced || !active) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    rawY.set((px - 0.5) * 9);
    rawX.set((0.5 - py) * 9);
  };

  const reset = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      aria-current={active}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d', perspective: 1200 }}
      className={cn(
        'hairline-grid group relative flex aspect-[16/10] w-full overflow-hidden rounded-sm border border-[var(--rule-soft)] bg-[var(--paper-2)] text-left transition-opacity duration-700',
        active ? 'opacity-100' : 'opacity-45',
      )}
    >
      {/* The diagram only mounts for the centred card, so the page never runs
          six WebGL contexts at once. */}
      {active ? (
        <ProjectVisualScene
          kind={kind}
          className="absolute inset-y-0 right-0 w-[58%] sm:w-[56%]"
        />
      ) : null}

      <span
        className="relative flex w-[46%] shrink-0 flex-col justify-between p-8 sm:p-12"
        style={{ transform: 'translateZ(38px)' }}
      >
        <span className="block">
          <span className="kicker">{project.category || 'Project'}</span>
          <span className="mt-4 block text-[clamp(1.25rem,2.6vw,2.3rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            {project.title}
          </span>
        </span>
        <span className="flex flex-wrap gap-x-3 gap-y-1">
          {project.tech.slice(0, 5).map((tech) => (
            <span key={tech} className="text-[11px] text-[var(--ink-soft)]">
              {tech}
            </span>
          ))}
        </span>
      </span>

      {/* Names the mechanism the diagram is showing. */}
      <span className="pointer-events-none absolute bottom-4 right-0 w-[58%] px-6 text-center sm:w-[56%]">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
          {caption}
        </span>
      </span>
    </motion.button>
  );
}

/**
 * Horizontal rail with the neighbouring projects peeking in at both edges, and
 * a metadata row beneath describing whichever card is currently centred.
 */
export function SelectedProjects({ projects }: { projects: Project[] }) {
  const railRef = React.useRef<HTMLDivElement>(null);
  const itemRefs = React.useRef<Array<HTMLDivElement | null>>([]);
  const [active, setActive] = React.useState(0);

  const syncActive = React.useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const center = rail.scrollLeft + rail.clientWidth / 2;
    let nearest = 0;
    let best = Number.POSITIVE_INFINITY;
    itemRefs.current.forEach((node, index) => {
      if (!node) return;
      const itemCenter = node.offsetLeft + node.offsetWidth / 2;
      const distance = Math.abs(itemCenter - center);
      if (distance < best) {
        best = distance;
        nearest = index;
      }
    });
    setActive(nearest);
  }, []);

  const scrollTo = (index: number) => {
    const node = itemRefs.current[index];
    const rail = railRef.current;
    if (!node || !rail) return;
    rail.scrollTo({
      left: node.offsetLeft - (rail.clientWidth - node.offsetWidth) / 2,
      behavior: 'smooth',
    });
  };

  if (projects.length === 0) return null;
  const current = projects[Math.min(active, projects.length - 1)];

  return (
    <section id="work" className="scroll-mt-24 py-20 sm:py-28" aria-labelledby="work-heading">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        <Reveal className="flex items-end justify-between gap-6">
          <div>
            <p className="kicker">{String(projects.length).padStart(2, '0')} projects</p>
            <h2
              id="work-heading"
              className="mt-3 text-[clamp(1.6rem,3.4vw,2.6rem)] font-medium tracking-tight"
            >
              Selected projects
            </h2>
          </div>
          <div className="hidden gap-2 sm:flex">
            <button
              type="button"
              onClick={() => scrollTo(Math.max(0, active - 1))}
              disabled={active === 0}
              aria-label="Previous project"
              className="grid h-10 w-10 place-items-center rounded-full border border-[var(--rule)] transition-colors hover:border-[var(--ink)] disabled:opacity-30"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTo(Math.min(projects.length - 1, active + 1))}
              disabled={active === projects.length - 1}
              aria-label="Next project"
              className="grid h-10 w-10 place-items-center rounded-full border border-[var(--rule)] transition-colors hover:border-[var(--ink)] disabled:opacity-30"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>
      </div>

      <div
        ref={railRef}
        onScroll={syncActive}
        className="rail mt-10 px-[12vw] py-1 sm:px-[18vw]"
      >
        {projects.map((project, index) => (
          <div
            key={project.id}
            ref={(node) => {
              itemRefs.current[index] = node;
            }}
            className="w-[76vw] max-w-[62rem]"
          >
            <ProjectPlate
              project={project}
              active={index === active}
              onSelect={() => scrollTo(index)}
            />
          </div>
        ))}
      </div>

      {/* Metadata for the centred card. */}
      <div className="mx-auto mt-8 max-w-[1600px] px-6 sm:px-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="rule grid gap-6 pt-5 md:grid-cols-12"
          >
            <div className="flex gap-5 md:col-span-5">
              <span className="text-[13px] tabular-nums text-[var(--ink-faint)]">
                {String(active + 1).padStart(2, '0')}
              </span>
              <div>
                <p className="text-[15px] font-medium">
                  {current.title}{' '}
                  {current.category ? (
                    <span className="text-[var(--ink-faint)]">{current.category}</span>
                  ) : null}
                </p>
                <p className="mt-2 max-w-[46ch] text-[13.5px] leading-relaxed text-[var(--ink-soft)]">
                  {current.description}
                </p>
              </div>
            </div>

            <div className="md:col-span-4">
              <p className="kicker">Outcomes</p>
              <ul className="mt-2.5 space-y-1.5">
                {current.highlights.slice(0, 3).map((highlight) => (
                  <li key={highlight} className="text-[13.5px] leading-relaxed">
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-3">
              <p className="kicker">Stack</p>
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--ink-soft)]">
                {current.tech.join(', ')}
              </p>
              {current.link || current.repo ? (
                <div className="mt-4 flex gap-4">
                  {current.link ? (
                    <a
                      href={current.link}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="link-wipe inline-flex items-center gap-1 text-[13px]"
                    >
                      Project link <ArrowUpRight className="h-3 w-3" />
                    </a>
                  ) : null}
                  {current.repo ? (
                    <a
                      href={current.repo}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="link-wipe inline-flex items-center gap-1 text-[13px]"
                    >
                      Code <Github className="h-3 w-3" />
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
