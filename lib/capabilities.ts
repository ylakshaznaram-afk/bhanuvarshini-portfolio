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

/**
 * Other names a few skills go by, kept to names that mean the same thing: a
 * record that says "continuous delivery" names CI/CD. Each matches word for word.
 * A bare "agent" is left out, as "user agent" and "build agent" are not AI agents.
 */
const ALIASES: Record<string, string[]> = {
  'ai agents': ['agentic', 'multi-agent'],
  'multi-agent systems': ['multi-agent'],
  'model benchmarking': ['benchmark', 'benchmarking'],
  'vector search': ['vector database', 'vector DB', 'vector DBs', 'vector store', 'vector backend'],
  'ci/cd': ['continuous integration', 'continuous delivery', 'continuous deployment'],
};

/**
 * Lower-case words, with the plural dropped from longer ones so "Systems" and
 * "system" read alike. Any symbol splits words, so "multi-agent" reads as
 * "multi agent".
 */
function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((token) => (token.length > 3 && token.endsWith('s') ? token.slice(0, -1) : token));
}

/** The same words padded with spaces, so a match respects word edges. */
function words(value: string): string {
  return ` ${tokens(value).join(' ')} `;
}

/**
 * The phrases a skill name stands for: the name itself, and each item in
 * brackets - "AWS (EKS, EC2, S3, SageMaker)" also stands for EKS, EC2 and so on.
 */
function phrases(skill: string): string[] {
  const main = skill.replace(/\(.*\)/, '').trim();
  const inner = skill.match(/\(([^)]*)\)/)?.[1] ?? '';
  return [main, ...inner.split(',').map((part) => part.trim())].filter(Boolean);
}

/** A project or role's text, split once into sentences. */
interface Evidence {
  id: string;
  stack: string[];
  sentences: Array<{ line: string; list: string[] }>;
  /** Words as written, for acronyms, which count only in capitals. */
  capitals: Set<string>;
}

function evidence(id: string, parts: string[], stack: string[]): Evidence {
  // Each field stands alone, so a phrase never runs from one into the next.
  const sentences = parts.flatMap((part) => part.split(/[.!?]\s+/)).filter((part) => part.trim());
  return {
    id,
    stack,
    sentences: sentences.map((sentence) => ({ line: words(sentence), list: tokens(sentence) })),
    capitals: new Set(parts.flatMap((part) => part.split(/[^A-Za-z0-9]+/))),
  };
}

/** Whether the words follow in order from `from`, skipping no more than two each time. */
function follows(sentence: string[], list: string[], from: number): boolean {
  if (list.length === 0) return true;
  for (let at = from; at < sentence.length && at <= from + 2; at += 1) {
    if (sentence[at] === list[0] && follows(sentence, list.slice(1), at + 1)) return true;
  }
  return false;
}

/**
 * Whether a record names a phrase. Its words must appear in order in one
 * sentence, with no more than two others between each, so "Multi-Agent
 * Systems" is named by "multi-agent planning systems" but "Supervised
 * Learning" is not named by "supervised a team on the learning platform". A
 * single word under four letters counts only as an acronym in capitals, as in
 * "RAG", so "Go" is never found in "go live"; such a skill is marked by its
 * stack entry instead.
 */
function names(record: Evidence, phrase: string): boolean {
  const list = tokens(phrase);
  if (list.length === 0) return false;
  if (list.length === 1 && phrase.replace(/[^A-Za-z0-9]/g, '').length < 4) {
    const acronym = /^[A-Z0-9]{2,}$/.test(phrase);
    return acronym && (record.capitals.has(phrase) || record.capitals.has(`${phrase}s`));
  }
  return record.sentences.some(({ list: sentence }) =>
    sentence.some((token, at) => token === list[0] && follows(sentence, list.slice(1), at + 1)),
  );
}

function mentions(record: Evidence, skill: string): boolean {
  const list = phrases(skill);
  // An exact stack entry, symbols and all, for the name or an item in brackets: "C++", "C#".
  const exact = list.map((phrase) => phrase.toLowerCase());
  if (record.stack.some((item) => exact.includes(item.trim().toLowerCase()))) return true;
  if (list.some((phrase) => names(record, phrase))) return true;
  const aliases = (ALIASES[skill.trim().toLowerCase()] ?? []).map(words);
  if (record.sentences.some(({ line }) => aliases.some((alias) => line.includes(alias)))) return true;
  // A stack entry named inside a longer skill name: "Transformers" in
  // "Hugging Face Transformers".
  const skillWords = words(skill);
  return record.stack.some((item) => {
    const needle = words(item);
    return needle.trim().length >= 4 && skillWords.includes(needle);
  });
}

function projectEvidence(project: Project): Evidence {
  return evidence(
    project.id,
    [project.title, project.category, project.description, ...project.highlights, ...project.tech],
    project.tech,
  );
}

function experienceEvidence(experience: Experience): Evidence {
  return evidence(
    experience.id,
    [experience.role, experience.summary, ...experience.highlights, ...experience.tech],
    experience.tech,
  );
}

export function capabilityRows(
  categories: SkillCategory[],
  projects: Project[],
  experiences: Experience[],
): CapabilityRow[] {
  const projectRecords = projects.map(projectEvidence);
  const experienceRecords = experiences.map(experienceEvidence);

  return categories.flatMap((category) =>
    category.skills.map((skill) => ({
      category,
      skill: skill.name,
      usage: {
        projects: projectRecords.filter((record) => mentions(record, skill.name)).map((record) => record.id),
        experiences: experienceRecords
          .filter((record) => mentions(record, skill.name))
          .map((record) => record.id),
      },
    })),
  );
}
