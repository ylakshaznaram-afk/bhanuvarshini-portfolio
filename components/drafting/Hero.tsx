'use client';

import * as React from 'react';
import { ArrowDownRight, Download, Mail } from 'lucide-react';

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
 *
 * Set as the control center's profile console, so the 3D screen above runs
 * straight on into it: a glowing status, the name lit, HUD chips, and the
 * drawing on a glass screen inside corner brackets.
 */
export function Hero({
  profile,
  projects,
  experiences,
  resumeHref,
}: {
  profile: Profile;
  projects: Project[];
  experiences: Experience[];
  resumeHref: string;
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
  // The title block's last row: its cells carry no hairline below them.
  const lastRow = titleBlock.length % 2 === 0 ? titleBlock.length - 2 : titleBlock.length - 1;

  return (
    <section id="top" aria-labelledby="hero-name" className="relative pt-16">
      {/* Where the 3D screen hands over: a cyan horizon and its glow, and the
          scene's corner brackets framing this screen too. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0">
        <div className="h-px bg-[linear-gradient(90deg,transparent,rgb(var(--d-cyan)/0.5)_30%,rgb(var(--d-cyan)/0.5)_70%,transparent)]" />
        <div className="h-56 bg-[radial-gradient(50%_100%_at_50%_0%,rgb(var(--d-cyan)/0.09),transparent)]" />
      </div>
      <span aria-hidden className="pointer-events-none absolute left-[22px] top-6 hidden h-[34px] w-[34px] border-l-[1.5px] border-t-[1.5px] border-d-cyan/45 lg:block" />
      <span aria-hidden className="pointer-events-none absolute right-[22px] top-6 hidden h-[34px] w-[34px] border-r-[1.5px] border-t-[1.5px] border-d-cyan/45 lg:block" />
      <span aria-hidden className="pointer-events-none absolute bottom-6 left-[22px] hidden h-[34px] w-[34px] border-b-[1.5px] border-l-[1.5px] border-d-cyan/45 lg:block" />
      <span aria-hidden className="pointer-events-none absolute bottom-6 right-[22px] hidden h-[34px] w-[34px] border-b-[1.5px] border-r-[1.5px] border-d-cyan/45 lg:block" />

      <div className="relative mx-auto grid max-w-[1440px] gap-x-12 gap-y-14 px-4 pb-16 pt-10 sm:px-8 sm:pt-16 lg:grid-cols-12 lg:px-12 lg:pb-24 lg:pt-20">
        <div className="min-w-0 lg:col-span-6 xl:col-span-6">
          {profile.availability ? (
            <p className="d-kicker rounded-2xl border border-d-cyan/25 bg-d-film-2/70 py-2 pl-3.5 pr-4 shadow-[0_0_28px_-8px_rgb(var(--d-cyan)/0.45)] motion-safe:before:animate-pulse sm:rounded-full">
              {profile.availability}
            </p>
          ) : null}

          <h1
            id="hero-name"
            className="d-display d-glow mt-7 text-[clamp(3.4rem,8.2vw,7.6rem)] text-d-ink [overflow-wrap:anywhere]"
          >
            {profile.name.split(/\s+/).map((part, index) => (
              <span key={`${part}-${index}`} className="block">
                {part}
              </span>
            ))}
          </h1>

          {/* Her title as the lit chip, in the scene's amber. */}
          <p className="d-cond mt-7 inline-flex items-center gap-3 rounded-2xl border border-d-signal/45 bg-d-signal/[0.07] px-4 py-2 text-[clamp(1.05rem,1.6vw,1.3rem)] font-semibold uppercase leading-tight tracking-[0.02em] shadow-[0_0_30px_-10px_rgb(var(--d-signal)/0.7)] sm:rounded-full">
            <span
              aria-hidden
              className="h-2 w-2 shrink-0 rounded-full bg-d-signal shadow-[0_0_10px_2px_rgb(var(--d-signal)/0.6)]"
            />
            {profile.title}
          </p>

          {/* Her specialisms, as she lists them in the dashboard. */}
          {taglines.length ? (
            <ul aria-label="Specialisms" className="mt-4 flex flex-wrap gap-2">
              {taglines.map((tagline, index) => (
                <li
                  key={`${tagline}-${index}`}
                  className="d-label inline-flex items-center gap-2 rounded-full border border-d-cyan/25 bg-d-cyan/[0.05] px-3 py-1.5 !text-d-ink"
                >
                  <span
                    aria-hidden
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-d-cyan shadow-[0_0_6px_1px_rgb(var(--d-cyan)/0.8)]"
                  />
                  {tagline}
                </li>
              ))}
            </ul>
          ) : null}

          <div aria-hidden className="d-rule mt-8 w-[min(320px,70%)]" />

          <p className="mt-6 max-w-[46ch] text-[18px] leading-[1.55] text-d-ink sm:text-[19px]">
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
          </div>

          {/* The title block, as a glass readout with cyan hairlines between
              its cells and none along the panel's own edge. */}
          {titleBlock.length ? (
            <dl className="d-panel mt-12 grid sm:grid-cols-2">
              {titleBlock.map((cell, index) => (
                <div
                  key={cell.label}
                  className={cn(
                    'min-w-0 border-d-cyan/15 px-5 py-4',
                    index < titleBlock.length - 1 && 'border-b',
                    index >= lastRow && 'sm:border-b-0',
                    index % 2 === 0 && index < titleBlock.length - 1 && 'sm:border-r',
                    index % 2 === 0 && index === titleBlock.length - 1 && 'sm:col-span-2',
                  )}
                >
                  <dt className="d-label">{cell.label}</dt>
                  <dd className="mt-1 text-[15px] leading-snug">{cell.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>

        {entries.length ? (
          <div className="min-w-0 lg:col-span-6">
            <figure className="d-panel d-ticks relative p-3 sm:p-5">
              {/* The scene's floor grid, brightest under the stack and fading
                  toward the glass's edge, with the pedestal's glow on it - as
                  every sheet's figure has. Its own layer: the panel's
                  background would replace the grid's. */}
              <div
                aria-hidden
                className="d-grid-paper pointer-events-none absolute inset-0 rounded-[inherit] [mask-image:radial-gradient(ellipse_at_50%_45%,#000_35%,transparent_80%)]"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-[10%] bottom-[12%] top-[28%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(var(--d-cyan)/0.13),transparent)]"
              />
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
              <figcaption className="relative mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 border-t border-d-cyan/15 pt-3">
                <span className="d-kicker">Fig. 0 · Where each project sits in an LLM stack</span>
                <span className="d-label">Select a layer to open its sheet</span>
              </figcaption>
            </figure>

            {/* The legend: each number set as the drawing's balloon, filled
                amber with its layer while it is the one under discussion. */}
            <ol aria-label="Layers, top to bottom" className="mt-4 grid gap-2 sm:grid-cols-2">
              {[...entries].reverse().map((entry) => {
                const on = active === entry.n;
                return (
                  <li key={entry.project.id}>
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
                        'grid h-full grid-cols-[2rem_1fr] items-center gap-x-3 rounded-[12px] border px-3 py-2.5 transition-colors',
                        on
                          ? 'border-d-signal/50 bg-d-signal/[0.07] text-d-signal shadow-[0_0_24px_-10px_rgb(var(--d-signal)/0.8)]'
                          : 'border-d-cyan/[0.12] bg-d-film-2/50',
                      )}
                    >
                      <span
                        className={cn(
                          'd-tech grid h-8 w-8 place-items-center rounded-full border text-[11px] font-medium transition-colors',
                          on
                            ? 'border-d-signal bg-d-signal text-d-film shadow-[0_0_14px_rgb(var(--d-signal)/0.55)]'
                            : 'border-d-cyan/70 bg-d-film text-d-ink',
                        )}
                      >
                        {String(entry.n).padStart(2, '0')}
                      </span>
                      <span className="min-w-0">
                        <span className={cn('d-label block', on ? '!text-d-signal' : '!text-d-cyan')}>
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
