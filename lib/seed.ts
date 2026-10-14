import { getSeedContent } from './content';
import type { Portfolio } from './types';

/**
 * The username of the portfolio served at the site root. It follows whichever
 * profile SEED_PROFILE selects, so a second client's deployment lands on their
 * own portfolio rather than on the first client's.
 */
export const DEFAULT_USERNAME = getSeedContent().username;

export function createSeedPortfolio(userId: string): Portfolio {
  const content = getSeedContent();
  return {
    username: content.username,
    theme: content.theme,
    layout: content.layout,
    userId,
    published: true,
    profile: content.profile,
    stats: content.stats,
    experiences: content.experiences,
    projects: content.projects,
    skillCategories: content.skillCategories,
    education: content.education,
    certifications: content.certifications,
    updatedAt: new Date().toISOString(),
  };
}

/** A minimal starter portfolio for newly registered collaborators. */
export function createBlankPortfolio(
  userId: string,
  username: string,
  name: string,
  email: string,
): Portfolio {
  return {
    username,
    userId,
    published: true,
    profile: {
      name,
      title: 'AI/ML Engineer',
      location: '',
      phone: '',
      email,
      linkedin: '',
      github: '',
      website: '',
      availability: 'Open to opportunities',
      summary:
        'Add your professional summary from the admin dashboard - it appears right here on your live portfolio.',
      heroTaglines: ['Machine Learning', 'Applied AI', 'Data Engineering'],
      resumeUrl: '',
    },
    stats: [
      {
        id: 'stat_years',
        label: 'Years of Experience',
        value: 1,
        prefix: '',
        suffix: '+',
        decimals: 0,
        order: 1,
      },
      {
        id: 'stat_projects',
        label: 'Projects Shipped',
        value: 3,
        prefix: '',
        suffix: '',
        decimals: 0,
        order: 2,
      },
      {
        id: 'stat_models',
        label: 'Production Models',
        value: 2,
        prefix: '',
        suffix: '',
        decimals: 0,
        order: 3,
      },
    ],
    experiences: [],
    projects: [],
    skillCategories: [],
    education: [],
    certifications: [],
    updatedAt: new Date().toISOString(),
  };
}
