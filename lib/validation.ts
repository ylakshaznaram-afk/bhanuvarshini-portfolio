import { z } from 'zod';

const trimmed = (max: number) => z.string().trim().max(max);
const optionalUrl = z
  .string()
  .trim()
  .max(300)
  .refine((value) => value === '' || /^https?:\/\/|^\//.test(value), {
    message: 'Enter a full URL starting with http(s):// or a site path starting with /',
  });

export const profileSchema = z.object({
  name: trimmed(120).min(2, 'Name is required'),
  title: trimmed(120).min(2, 'Title is required'),
  location: trimmed(120),
  phone: trimmed(40),
  email: z.string().trim().email('Enter a valid email address'),
  linkedin: optionalUrl,
  github: optionalUrl,
  website: optionalUrl,
  availability: trimmed(120),
  summary: trimmed(1400).min(20, 'Write at least a couple of sentences'),
  heroTaglines: z.array(trimmed(80)).max(8),
  resumeUrl: optionalUrl,
});

export const experienceSchema = z.object({
  company: trimmed(120).min(1, 'Company is required'),
  role: trimmed(120).min(1, 'Role is required'),
  location: trimmed(120),
  startDate: trimmed(40).min(1, 'Start date is required'),
  endDate: trimmed(40),
  current: z.boolean(),
  summary: trimmed(600),
  highlights: z.array(trimmed(600)).max(20),
  tech: z.array(trimmed(60)).max(40),
  order: z.number().int().min(0).optional(),
});

export const projectSchema = z.object({
  title: trimmed(140).min(1, 'Title is required'),
  category: trimmed(80),
  description: trimmed(900).min(10, 'Add a short description'),
  highlights: z.array(trimmed(400)).max(12),
  tech: z.array(trimmed(60)).max(40),
  link: optionalUrl,
  repo: optionalUrl,
  featured: z.boolean(),
  order: z.number().int().min(0).optional(),
  context: trimmed(120).optional(),
  role: trimmed(600).optional(),
  problem: trimmed(900).optional(),
  approach: trimmed(1400).optional(),
  impact: trimmed(900).optional(),
});

export const skillSchema = z.object({
  name: trimmed(80).min(1, 'Skill name is required'),
  level: z.number().int().min(0).max(100),
});

export const skillCategorySchema = z.object({
  name: trimmed(100).min(1, 'Category name is required'),
  icon: trimmed(40),
  accent: z.enum(['cyan', 'violet', 'fuchsia', 'mint']),
  skills: z.array(skillSchema).max(40),
  order: z.number().int().min(0).optional(),
});

export const educationSchema = z.object({
  degree: trimmed(120).min(1, 'Degree is required'),
  field: trimmed(140),
  institution: trimmed(160).min(1, 'Institution is required'),
  location: trimmed(120),
  startYear: trimmed(12),
  endYear: trimmed(12),
  details: trimmed(600),
  order: z.number().int().min(0).optional(),
});

export const certificationSchema = z.object({
  title: trimmed(160).min(1, 'Certification title is required'),
  issuer: trimmed(160).min(1, 'Issuer is required'),
  issueDate: trimmed(60),
  credentialId: trimmed(120),
  credentialUrl: optionalUrl,
  courses: z.array(trimmed(200)).max(20),
  order: z.number().int().min(0).optional(),
});

export const statSchema = z.object({
  label: trimmed(80).min(1, 'Label is required'),
  value: z.number().min(0).max(1_000_000),
  prefix: trimmed(8),
  suffix: trimmed(8),
  decimals: z.number().int().min(0).max(2),
  order: z.number().int().min(0).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const registerSchema = z.object({
  name: trimmed(120).min(2, 'Name is required'),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters')
    .max(30)
    .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, 'Use lowercase letters, numbers and dashes'),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
});

export const contactSchema = z.object({
  username: trimmed(40),
  name: trimmed(120).min(2, 'Please tell me your name'),
  email: z.string().trim().email('Enter a valid email address'),
  subject: trimmed(160),
  message: trimmed(4000).min(10, 'Add a little more detail'),
});

export const settingsSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters')
    .max(30)
    .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, 'Use lowercase letters, numbers and dashes'),
  published: z.boolean(),
  layout: z.enum(['classic', 'exploded']).optional(),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z.string().min(8, 'Use at least 8 characters').max(200),
    confirmPassword: z.string().min(8),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

/**
 * Registry used by the generic `/api/admin/[collection]` handlers. The value
 * type is widened to a single record schema so the union of concrete shapes
 * still satisfies one `parse` signature.
 */
export const collectionSchemas: Record<
  'experiences' | 'projects' | 'skillCategories' | 'education' | 'certifications' | 'stats',
  z.ZodType<Record<string, unknown>>
> = {
  experiences: experienceSchema,
  projects: projectSchema,
  skillCategories: skillCategorySchema,
  education: educationSchema,
  certifications: certificationSchema,
  stats: statSchema,
};

export type ProfileInput = z.infer<typeof profileSchema>;
export type ExperienceInput = z.infer<typeof experienceSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type SkillCategoryInput = z.infer<typeof skillCategorySchema>;
export type EducationInput = z.infer<typeof educationSchema>;
export type CertificationInput = z.infer<typeof certificationSchema>;
export type StatInput = z.infer<typeof statSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
export type PasswordChangeInput = z.infer<typeof passwordChangeSchema>;
