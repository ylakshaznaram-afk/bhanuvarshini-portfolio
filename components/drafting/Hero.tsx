'use client';

import * as React from 'react';
import { ArrowDownRight, Box, Download, Mail } from 'lucide-react';

import { DrawingSlot } from '@/components/drawing/DrawingSlot';
import { finishAssembly, layerEntries, layerMapSpec, LAYER_NAMES } from '@/components/drawing/specs';
import type { Experience, Profile, Project } from '@/lib/types';
import { cn } from '@/lib/utils';
import { alignTo } from './AnchorAlign';
import { sheetId } from './sheet-id';

/**
 * The first screen: who she is, how to reach her, and the one drawing that
 * says what she does - her projects, each placed where it sits in an LLM stack.
 *
 * Each layer is a separate project. The drawing never presents them as one
 * system she built, and nothing claims they were connected.
 */
export function Hero({
  profile,
  projects,
  experiences,
  resumeHref,
  controlCenterHref = null,
}: {
  profile: Profile;
  projects: Project[];
  experiences: Experience[];
  resumeHref: string;
  /** The 3D control center, when this portfolio has one. */
  controlCenterHref?: string | null;
}) {
  const entries = React.useMemo(() => layerEntries(projects), [projects]);
  const assembly = React.useMemo(() => finishAssembly(layerMapSpec(entries)), [entries]);
  const [active, setActive] = React.useState<number | null>(null);

  const current = experiences.find((experience) => experience.current) ?? experiences[0];
  const taglines = profile.heroTaglines.slice(0, 4);
  const linkedinLabel = profile.linkedin.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

  const open = (n: number) => {
    const id = sheetId(n);
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ block: 'start' });
    // Sheets render as they arrive and can shift the page under the jump;
    // hold the target in place while they settle.
    alignTo(id);
    // Move focus with the view, so keyboard users continue from the sheet.
    target.focus({ preventScroll: true });
    window.history.replaceState(null, '', `#${id}`);
  };

  const titleBlock = [
    profile.location && { label: 'Based in', value: profile.location },
    current && {
      label: current.current ? 'Currently' : 'Most recently',
      value: `${current.role}, ${current.company}`,
    },
    profile.email && {
      label: 'Email',
      value: (
        <a href={`mailto:${profile.email}`} className="d-link break-all">
          {profile.email}
        </a>
      ),
    },
    profile.linkedin && {
      label: 'LinkedIn',
      value: (
        <a href={profile.linkedin} target="_blank" rel="noreferrer noopener" className="d-link break-all">
          {linkedinLabel}
        </a>
      ),
    },
  ].filter(Boolean) as Array<{ label: string; value: React.ReactNode }>;

  return (
    <section id="top" aria-labelledby="hero-name" className="relative pt-16">
      <div className="mx-auto grid max-w-[1440px] gap-x-12 gap-y-14 px-4 pb-16 pt-10 sm:px-8 sm:pt-16 lg:grid-cols-12 lg:px-12 lg:pb-24 lg:pt-20">
        <div className="min-w-0 lg:col-span-6 xl:col-span-6">
          {profile.availability ? (
            <p className="d-label flex items-center gap-2.5 !text-d-ink">
              <span aria-hidden className="h-2 w-2 shrink-0 bg-d-signal" />
              {profile.availability}
            </p>
          ) : null}

          <h1
            id="hero-name"
            className="d-display mt-6 text-[clamp(3.4rem,8.2vw,7.6rem)] [overflow-wrap:anywhere]"
          >
            {profile.name.split(/\s+/).map((part, index) => (
              <span key={`${part}-${index}`} className="block">
                {part}
              </span>
            ))}
          </h1>

          <p className="d-cond mt-6 text-[clamp(1.25rem,2vw,1.6rem)] font-semibold uppercase leading-tight tracking-[0.01em]">
            {profile.title}
          </p>

          {/* Her specialisms, as she lists them in the dashboard. */}
          {taglines.length ? (
            <ul aria-label="Specialisms" className="mt-4 flex flex-wrap gap-x-6 gap-y-1.5">
              {taglines.map((tagline, index) => (
                <li key={`${tagline}-${index}`} className="d-label flex items-center gap-2.5 !text-d-ink">
                  <span aria-hidden className="h-1.5 w-1.5 shrink-0 bg-d-ink" />
                  {tagline}
                </li>
              ))}
            </ul>
          ) : null}

          <p className="mt-5 max-w-[46ch] text-[18px] leading-[1.55] text-d-ink sm:text-[19px]">
            {profile.summary}
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            {projects.length ? (
              <a href="#work" className="d-btn">
                View the work
                <ArrowDownRight aria-hidden className="h-4 w-4" />
              </a>
            ) : null}
            <a href={resumeHref} download className="d-btn is-outline">
              <Download aria-hidden className="h-4 w-4" />
              Download CV
            </a>
            <a href="#contact" className="d-btn is-outline">
              <Mail aria-hidden className="h-4 w-4" />
              Contact
            </a>
            {controlCenterHref ? (
              <a href={controlCenterHref} className="d-btn is-outline">
                <Box aria-hidden className="h-4 w-4" />
                Explore in 3D
              </a>
            ) : null}
          </div>

          {titleBlock.length ? (
            <dl className="mt-12 grid border-l border-t border-d-ink/60 sm:grid-cols-2">
              {titleBlock.map((cell) => (
                <div key={cell.label} className="min-w-0 border-b border-r border-d-ink/60 px-4 py-3">
                  <dt className="d-label">{cell.label}</dt>
                  <dd className="mt-1 text-[15px] leading-snug">{cell.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>

        {entries.length ? (
          <div className="min-w-0 lg:col-span-6">
            <figure className="d-ticks d-grid-paper relative border border-d-ink/20 bg-d-film-2/40 p-3 sm:p-5">
              <DrawingSlot
                assembly={assembly}
                active={active}
                onActiveChange={setActive}
                onSelect={open}
                mode="intro"
                lift
                label={`Exploded drawing of where each of ${entries.length} projects sits in an LLM stack, from ${LAYER_NAMES[entries[0].kind].toLowerCase()} at the bottom to ${LAYER_NAMES[entries[entries.length - 1].kind].toLowerCase()} at the top. Each layer is a separate project, not part of one system, and is numbered with the sheet that covers it.`}
                className="mx-auto max-h-[min(68vh,640px)]"
                style={{ maxWidth: `calc(min(68vh, 640px) * ${assembly.frame.width / assembly.frame.height})` }}
              />
              <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-d-ink/20 pt-3">
                <span className="d-label">Fig. 0 · Where each project sits in an LLM stack</span>
                <span className="d-label">Select a layer to open its sheet</span>
              </figcaption>
            </figure>

            <ol aria-label="Layers, top to bottom" className="mt-5 grid gap-x-6 sm:grid-cols-2">
              {[...entries].reverse().map((entry) => {
                const on = active === entry.n;
                return (
                  <li key={entry.project.id} className="border-b border-d-ink/15">
                    <a
                      href={`#${sheetId(entry.n)}`}
                      onClick={(event) => {
                        event.preventDefault();
                        open(entry.n);
                      }}
                      onMouseEnter={() => setActive(entry.n)}
                      onMouseLeave={() => setActive(null)}
                      onFocus={() => setActive(entry.n)}
                      onBlur={() => setActive(null)}
                      className={cn(
                        'grid grid-cols-[2.25rem_1fr] items-baseline gap-x-2 py-2.5 transition-colors',
                        on && 'text-d-signal',
                      )}
                    >
                      <span className={cn('d-label', on && '!text-d-signal')}>
                        {String(entry.n).padStart(2, '0')}
                      </span>
                      <span className="min-w-0">
                        <span className={cn('d-label block', on && '!text-d-signal')}>
                          {LAYER_NAMES[entry.kind]}
                        </span>
                        <span className="block text-[15px] font-medium leading-snug">
                          {entry.project.title}
                        </span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : null}
      </div>
    </section>
  );
}
