import type {
  Certification,
  Education,
  Experience,
  Profile,
  Project,
  SkillCategory,
  Stat,
} from '../types';
import type { ClientContent } from './types';

/**
 * Chetan Anand's portfolio content.
 *
 * Wording is his own, taken from what he sent. Anything he has not supplied yet
 * is marked PLACEHOLDER below rather than invented - this is a real engineer's
 * professional page, so a fabricated metric or employer would be a liability,
 * not a gap in the design.
 *
 * Seeds a database on its first boot only. After that the dashboard is the
 * source of truth, so he can replace every placeholder himself.
 */

const profile: Profile = {
  name: 'Chetan Anand',
  title: 'AI Engineer',
  // PLACEHOLDER: not supplied. The hero omits the line entirely when empty.
  location: '',
  phone: '',
  email: 'chetan.anandp9@gmail.com',
  linkedin: '',
  github: '',
  website: '',
  // Deliberately blank. He is currently employed at Salesforce, and announcing
  // availability on his behalf is not something to guess at.
  availability: '',
  summary:
    'I build enterprise AI knowledge and retrieval systems for Salesforce Help Agent, with a focus on making customer-support responses more accurate, grounded, and reliable at scale. My work spans retrieval experimentation, AI-agent evaluation, production monitoring, and integrations across Data Cloud, KAAS, and agent platforms.',
  heroTaglines: [
    'AI Knowledge & Retrieval Systems',
    'Agent Evaluation & Quality Gates',
    'Production Monitoring & Drift Detection',
  ],
  resumeUrl: '',
};

/**
 * PLACEHOLDER: no figures supplied. The stats band hides itself when this is
 * empty, so the page reads correctly with nothing invented to fill it.
 */
const stats: Stat[] = [];

const experiences: Experience[] = [
  {
    id: 'exp_salesforce',
    company: 'Salesforce',
    role: 'Lead Software Engineer',
    location: '',
    startDate: 'May 2026',
    endDate: '',
    current: true,
    summary:
      'Data & AI Engineering | Help Agent and Knowledge Systems. Building enterprise AI knowledge and retrieval systems for Salesforce Help Agent, making customer-support responses more accurate, grounded, and reliable at scale.',
    // These become the results the inference core returns, so they are his
    // sentences rather than paraphrases.
    highlights: [
      'Built evaluation workflows for knowledge-agent skills, including pull-request checks, nightly regression testing, quality thresholds, drift detection, and team notifications.',
      'Compared baseline and challenger agents using consistent datasets, reporting retrieval and answer-quality changes before release.',
      'Ran retrieval experimentation across the Help Agent knowledge stack to improve grounding and answer accuracy.',
      'Integrated agent systems across Data Cloud, KAAS, and agent platforms.',
      'Monitored AI agents in production, including drift detection and automated team notification.',
    ],
    tech: ['Data Cloud', 'KAAS', 'Agent Platforms', 'Retrieval', 'Evaluation'],
    order: 1,
  },
  // PLACEHOLDER: he asked for these three to stand in until he sends details.
  {
    id: 'exp_company_a',
    company: 'Company A',
    role: 'PLACEHOLDER - role to be supplied',
    location: '',
    startDate: '',
    endDate: '',
    current: false,
    summary: 'Details to be added.',
    highlights: [],
    tech: [],
    order: 2,
  },
  {
    id: 'exp_company_b',
    company: 'Company B',
    role: 'PLACEHOLDER - role to be supplied',
    location: '',
    startDate: '',
    endDate: '',
    current: false,
    summary: 'Details to be added.',
    highlights: [],
    tech: [],
    order: 3,
  },
  {
    id: 'exp_company_c',
    company: 'Company C',
    role: 'PLACEHOLDER - role to be supplied',
    location: '',
    startDate: '',
    endDate: '',
    current: false,
    summary: 'Details to be added.',
    highlights: [],
    tech: [],
    order: 4,
  },
];

const projects: Project[] = [
  {
    id: 'proj_agent_eval',
    title: 'AI Agent Evaluation & Quality Gates',
    // Matches the `evaluation` diagram: candidate runs scored against a
    // threshold before rollout, which is exactly what he describes.
    category: 'Evaluation',
    description:
      'Built evaluation workflows for knowledge-agent skills, including pull-request checks, nightly regression testing, quality thresholds, drift detection, and team notifications. The framework compares baseline and challenger agents using consistent datasets and reports retrieval and answer-quality changes before release.',
    highlights: [
      'Pull-request checks and nightly regression testing for knowledge-agent skills.',
      'Quality thresholds and drift detection, with automated team notifications.',
      'Baseline against challenger agents on consistent datasets.',
      'Reports retrieval and answer-quality changes before release.',
    ],
    tech: ['Agent Evaluation', 'Regression Testing', 'Drift Detection', 'Quality Gates'],
    link: '',
    repo: '',
    featured: true,
    order: 1,
  },
  {
    id: 'proj_retrieval_opt',
    title: 'Help Agent Retrieval Optimization',
    // Matches the `retrieval` diagram. PLACEHOLDER: his description was cut off
    // mid-message; this is a holding line drawn only from the title and his
    // summary, to be replaced with his own wording.
    category: 'Retrieval',
    description:
      'PLACEHOLDER - description to be supplied. Retrieval experimentation for Salesforce Help Agent, improving how accurately and reliably supporting knowledge is found and grounded.',
    highlights: [],
    tech: ['Retrieval', 'Knowledge Systems'],
    link: '',
    repo: '',
    featured: true,
    order: 2,
  },
];

/**
 * PLACEHOLDER: drawn only from the technologies he named. The 3D skills globe
 * renders one point per skill, so this wants his real list to fill out.
 */
const skillCategories: SkillCategory[] = [
  {
    id: 'skill_ai',
    name: 'AI & Agents',
    icon: 'Bot',
    accent: 'cyan',
    skills: [
      { name: 'AI Agents', level: 92 },
      { name: 'Agent Evaluation', level: 92 },
      { name: 'Knowledge Systems', level: 90 },
      { name: 'Quality Gates', level: 88 },
    ],
    order: 1,
  },
  {
    id: 'skill_retrieval',
    name: 'Retrieval',
    icon: 'Search',
    accent: 'violet',
    skills: [
      { name: 'Retrieval Experimentation', level: 92 },
      { name: 'Grounding', level: 88 },
      { name: 'Answer Quality', level: 88 },
    ],
    order: 2,
  },
  {
    id: 'skill_platform',
    name: 'Platform',
    icon: 'Cloud',
    accent: 'mint',
    skills: [
      { name: 'Data Cloud', level: 88 },
      { name: 'KAAS', level: 86 },
      { name: 'Agent Platforms', level: 88 },
    ],
    order: 3,
  },
  {
    id: 'skill_production',
    name: 'Production',
    icon: 'Activity',
    accent: 'fuchsia',
    skills: [
      { name: 'Production Monitoring', level: 90 },
      { name: 'Drift Detection', level: 88 },
      { name: 'Regression Testing', level: 88 },
    ],
    order: 4,
  },
];

/** PLACEHOLDER: not supplied. */
const education: Education[] = [
  {
    id: 'edu_placeholder',
    degree: 'PLACEHOLDER - degree to be supplied',
    field: '',
    institution: 'Institution to be supplied',
    location: '',
    startYear: '',
    endYear: '',
    details: '',
    order: 1,
  },
];

/** PLACEHOLDER: he asked for two stand-ins until he sends the real ones. */
const certifications: Certification[] = [
  {
    id: 'cert_one',
    title: 'Certificate 1',
    issuer: 'Issuer to be supplied',
    issueDate: '',
    credentialId: '',
    credentialUrl: '',
    courses: [],
    order: 1,
  },
  {
    id: 'cert_two',
    title: 'Certificate 2',
    issuer: 'Issuer to be supplied',
    issueDate: '',
    credentialId: '',
    credentialUrl: '',
    courses: [],
    order: 2,
  },
];

export const chetanAnand: ClientContent = {
  username: 'chetananand',
  theme: 'nebula',
  // His site keeps the original design until he chooses otherwise.
  layout: 'classic',
  profile,
  stats,
  experiences,
  projects,
  skillCategories,
  education,
  certifications,
};
