import type {
  Certification,
  Education,
  Experience,
  Profile,
  Project,
  SkillCategory,
  Stat,
  PortfolioTheme,
} from '../types';

/**
 * Everything that makes one client's portfolio, kept apart from the app so a
 * single codebase can serve several of them.
 */
export interface ClientContent {
  username: string;
  theme: PortfolioTheme;
  profile: Profile;
  stats: Stat[];
  experiences: Experience[];
  projects: Project[];
  skillCategories: SkillCategory[];
  education: Education[];
  certifications: Certification[];
}
