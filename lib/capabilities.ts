import type { Experience, Project, SkillCategory } from './types';

/**
 * Where each listed skill was actually used, worked out from her own words.
 *
 * A skill counts as used in a project or role only when that record's text -
 * its stack, title, category, description, summary or highlights - names it.
 * Nothing is inferred beyond the match, so a skill with no evidence simply
 * shows no marks rather than borrowing one.
 */

export interface Usage {
  /** Ids of projects whose own text names the skill. */
  projects: string[];
  /** Ids of experiences whose own text names the skill. */
  experiences: string[];
}

export interface CapabilityRow {
  category: SkillCategory;
  skill: string;
  usage: Usage;
}

/** Lower-case words only, padded with spaces so matches respect word edges. */
function words(value: string): string {
  return ` ${value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
}

/**
 * The phrases a skill name stands for: the name itself, and each item in
 * brackets - "AWS (EKS, EC2, S3, SageMaker)" also stands for EKS, EC2 and so on.
 */
function phrases(skill: string): string[] {
  const main = skill.replace(/\(.*\)/, '').trim();
  const inner = skill.match(/\(([^)]*)\)/)?.[1] ?? '';
  const list = [main, ...inner.split(',').map((part) => part.trim())].filter(Boolean);
  // "LLMs" should match "LLM": accept a trailing plural on short acronyms.
  const singular = list
    .filter((phrase) => /^[A-Z0-9]{2,}s$/.test(phrase))
    .map((phrase) => phrase.slice(0, -1));
  return [...list, ...singular].map(words).filter((phrase) => phrase.trim().length >= 2);
}

function mentions(text: string, skill: string, stack: string[]): boolean {
  const haystack = words(text);
  if (phrases(skill).some((phrase) => haystack.includes(phrase))) return true;
  // A stack entry named inside a longer skill name: "Transformers" in
  // "Hugging Face Transformers".
  const skillWords = words(skill);
  return stack.some((item) => {
    const needle = words(item);
    return needle.trim().length >= 4 && skillWords.includes(needle);
  });
}

function projectText(project: Project): string {
  return [project.title, project.category, project.description, ...project.highlights, ...project.tech].join(' \n ');
}

function experienceText(experience: Experience): string {
  return [experience.role, experience.summary, ...experience.highlights, ...experience.tech].join(' \n ');
}

export function capabilityRows(
  categories: SkillCategory[],
  projects: Project[],
  experiences: Experience[],
): CapabilityRow[] {
  const projectTexts = projects.map((project) => ({ id: project.id, text: projectText(project), stack: project.tech }));
  const experienceTexts = experiences.map((experience) => ({
    id: experience.id,
    text: experienceText(experience),
    stack: experience.tech,
  }));

  return categories.flatMap((category) =>
    category.skills.map((skill) => ({
      category,
      skill: skill.name,
      usage: {
        projects: projectTexts.filter((entry) => mentions(entry.text, skill.name, entry.stack)).map((entry) => entry.id),
        experiences: experienceTexts
          .filter((entry) => mentions(entry.text, skill.name, entry.stack))
          .map((entry) => entry.id),
      },
    })),
  );
}
