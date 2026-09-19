'use client';

import * as React from 'react';
import { motion } from 'framer-motion';

import { SkillsGlobeScene } from '@/components/three/Scene';
import type { SkillCategory } from '@/lib/types';
import { Reveal } from './motion-primitives';
import { useSceneVariant } from './theme';

/**
 * A typographic register of the stack, with the rotating constellation above it
 * as the one piece of spectacle this section allows itself.
 */
export function SkillsMatrix({ categories }: { categories: SkillCategory[] }) {
  const sceneVariant = useSceneVariant();
  const [narrow, setNarrow] = React.useState(false);

  React.useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const sync = () => setNarrow(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  // 24 tags at phone width ran off both edges and collided with each other.
  const perCategory = narrow ? 2 : 4;
  const globeSkills = React.useMemo(
    () =>
      categories.flatMap((category) =>
        category.skills.slice(0, perCategory).map((skill) => ({
          name: skill.name,
          accent: category.accent,
        })),
      ),
    [categories, perCategory],
  );

  if (categories.length === 0) return null;

  return (
    <section id="skills" className="scroll-mt-24 py-20 sm:py-28" aria-labelledby="skills-heading">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        <Reveal>
          <p className="kicker">Toolkit</p>
          <h2
            id="skills-heading"
            className="mt-3 text-[clamp(1.6rem,3.4vw,2.6rem)] font-medium tracking-tight"
          >
            Skills
          </h2>
        </Reveal>
      </div>

      <Reveal className="mt-8">
        <SkillsGlobeScene
          skills={globeSkills}
          variant={sceneVariant}
          radius={narrow ? 3.1 : 4.2}
          className="h-[20rem] w-full sm:h-[28rem]"
        />
      </Reveal>

      <div className="mx-auto mt-12 max-w-[1600px] px-6 sm:px-10">
        <div className="rule grid gap-x-10 gap-y-12 pt-12 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => (
            <Reveal key={category.id} delay={index * 0.05}>
              <div className="flex items-baseline gap-3">
                <span className="text-[12px] tabular-nums text-[var(--ink-faint)]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3 className="text-[16px] font-medium tracking-tight">{category.name}</h3>
              </div>

              <ul className="mt-5 space-y-3">
                {category.skills.map((skill, skillIndex) => (
                  <li key={skill.name}>
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="text-[14px]">{skill.name}</span>
                      <span className="text-[11px] tabular-nums text-[var(--ink-faint)]">
                        {skill.level}
                      </span>
                    </div>
                    <div className="mt-1.5 h-px w-full bg-[var(--rule-soft)]">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: skill.level / 100 }}
                        viewport={{ once: true, margin: '-40px' }}
                        transition={{
                          duration: 0.9,
                          delay: skillIndex * 0.04,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        style={{ transformOrigin: 'left' }}
                        className="h-px w-full bg-[var(--ink)]"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
