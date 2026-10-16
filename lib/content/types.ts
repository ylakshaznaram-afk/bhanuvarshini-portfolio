import type {
  Certification,
  Education,
  Experience,
  Profile,
  Project,
  SkillCategory,
  Stat,
  PortfolioLayout,
  PortfolioTheme,
} from '../types';

/**
 * Everything that makes one client's portfolio, kept apart from the app so a
 * single codebase can serve several of them.
 */
export interface ClientContent {
  username: string;
  theme: PortfolioTheme;
  layout: PortfolioLayout;
  /**
   * Whether this client's deployment serves the 3D control center in
   * public/control-center. Keep in step with CONTROL_CENTER_PROFILES in
   * next.config.mjs, which serves or redirects the page.
   */
  controlCenter?: boolean;
  profile: Profile;
  stats: Stat[];
  experiences: Experience[];
  projects: Project[];
  skillCategories: SkillCategory[];
  education: Education[];
  certifications: Certification[];
}
