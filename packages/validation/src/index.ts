import { z } from 'zod';

export const supportedLanguageSchema = z.enum(['ml', 'en', 'ml-en']);

export const projectTypeSchema = z.enum([
  'feature_film',
  'short_film',
  'web_series',
  'documentary',
  'stage_play',
]);

export const projectStatusSchema = z.enum(['active', 'archived']);

export const createProjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Project title is required')
    .max(160, 'Project title must be 160 characters or fewer'),
  description: z
    .string()
    .trim()
    .max(1000, 'Description must be 1000 characters or fewer')
    .optional(),
  projectType: projectTypeSchema.default('feature_film'),
  initialScriptTitle: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .optional(),
  language: supportedLanguageSchema.default('ml'),
  formatId: z.string().trim().min(1).max(64).default('malayalam-film-v1'),
});

export const updateProjectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Project title cannot be empty')
    .max(160, 'Project title must be 160 characters or fewer')
    .optional(),
  description: z
    .string()
    .trim()
    .max(1000, 'Description must be 1000 characters or fewer')
    .nullable()
    .optional(),
  projectType: projectTypeSchema.optional(),
  status: projectStatusSchema.optional(),
});

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(120, 'Name must be 120 characters or fewer')
    .optional(),
  preferredLanguage: supportedLanguageSchema.optional(),
  preferredTemplate: z.string().trim().min(1).max(64).optional(),
  writingExperience: z.string().trim().max(64).nullable().optional(),
  onboardingCompleted: z.boolean().optional(),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
