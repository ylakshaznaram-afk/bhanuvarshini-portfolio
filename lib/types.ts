export type Role = 'owner' | 'member';

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
}

export interface SessionUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: Role;
}

export interface Profile {
  name: string;
  title: string;
  location: string;
  phone: string;
  email: string;
  linkedin: string;
  github: string;
  website: string;
  availability: string;
  summary: string;
  heroTaglines: string[];
  resumeUrl: string;
}

export interface Stat {
  id: string;
  label: string;
  value: number;
  prefix: string;
  suffix: string;
  decimals: number;
  order: number;
}

export interface Experience {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  summary: string;
  highlights: string[];
  tech: string[];
  order: number;
}

export interface Project {
  id: string;
  title: string;
  category: string;
  description: string;
  highlights: string[];
  tech: string[];
  link: string;
  repo: string;
  featured: boolean;
  order: number;
}

export interface Skill {
  name: string;
  level: number;
}

export interface SkillCategory {
  id: string;
  name: string;
  icon: string;
  accent: 'cyan' | 'violet' | 'fuchsia' | 'mint';
  skills: Skill[];
  order: number;
}

export interface Education {
  id: string;
  degree: string;
  field: string;
  institution: string;
  location: string;
  startYear: string;
  endYear: string;
  details: string;
  order: number;
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  issueDate: string;
  credentialId: string;
  credentialUrl: string;
  courses: string[];
  order: number;
}

export interface ContactMessage {
  id: string;
  portfolioUsername: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: string;
}

/** Palette a portfolio is rendered in. Absent on records seeded before themes
 *  existed, which is why every read defaults to 'editorial'. */
export type PortfolioTheme = 'editorial' | 'nebula';

export interface Portfolio {
  username: string;
  theme?: PortfolioTheme;
  userId: string;
  published: boolean;
  profile: Profile;
  stats: Stat[];
  experiences: Experience[];
  projects: Project[];
  skillCategories: SkillCategory[];
  education: Education[];
  certifications: Certification[];
  updatedAt: string;
}

export interface DatabaseShape {
  version: number;
  users: User[];
  portfolios: Portfolio[];
  messages: ContactMessage[];
  settings: {
    defaultUsername: string;
    allowRegistration: boolean;
  };
}

export type CollectionName =
  | 'experiences'
  | 'projects'
  | 'skillCategories'
  | 'education'
  | 'certifications'
  | 'stats';

export const COLLECTIONS: CollectionName[] = [
  'experiences',
  'projects',
  'skillCategories',
  'education',
  'certifications',
  'stats',
];

export interface ApiError {
  error: string;
  details?: unknown;
}
