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

export const createScriptSchema = z.object({
  projectId: z.string().uuid('Valid projectId is required'),
  title: z.string().trim().min(1, 'Script title is required').max(160),
  language: supportedLanguageSchema.default('ml'),
  formatId: z.string().trim().min(1).max(64).default('malayalam-film-v1'),
});

export const updateScriptSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  language: supportedLanguageSchema.optional(),
  formatId: z.string().trim().min(1).max(64).optional(),
});

export const saveScriptContentSchema = z.object({
  expectedRevision: z.number().int().positive(),
  content: z.object({
    type: z.literal('doc'),
    content: z.array(z.record(z.unknown())),
  }),
});

export type CreateScriptInput = z.infer<typeof createScriptSchema>;
export type UpdateScriptInput = z.infer<typeof updateScriptSchema>;
export type SaveScriptContentInput = z.infer<typeof saveScriptContentSchema>;

export const createSceneSchema = z.object({
  nodeId: z.string().trim().min(1).max(64),
  heading: z.string().trim().min(1).max(240),
  location: z.string().trim().max(160).nullable().optional(),
  interiorExterior: z.string().trim().max(32).nullable().optional(),
  timeOfDay: z.string().trim().max(64).nullable().optional(),
  summary: z.string().trim().max(1000).nullable().optional(),
});

export const updateSceneSchema = z.object({
  heading: z.string().trim().min(1).max(240).optional(),
  location: z.string().trim().max(160).nullable().optional(),
  interiorExterior: z.string().trim().max(32).nullable().optional(),
  timeOfDay: z.string().trim().max(64).nullable().optional(),
  summary: z.string().trim().max(1000).nullable().optional(),
});

export const reorderScenesSchema = z.object({
  sceneIds: z.array(z.string().uuid()).min(1),
});

export const createCharacterSchema = z.object({
  name: z.string().trim().min(1, 'Character name is required').max(120),
  aliases: z.array(z.string().trim().min(1).max(80)).default([]),
  age: z.string().trim().max(32).nullable().optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  characterArc: z.string().trim().max(1000).nullable().optional(),
});

export const updateCharacterSchema = createCharacterSchema.partial();

export const createVersionSchema = z.object({
  description: z.string().trim().max(240).optional(),
});

export const exportPdfSchema = z.object({
  pageSize: z.enum(['A4', 'LETTER']).default('A4'),
  fontFamily: z
    .enum(['Noto Sans Malayalam', 'Manjari', 'Noto Serif Malayalam'])
    .default('Noto Sans Malayalam'),
  fontSizePt: z.number().min(10).max(16).default(12),
  includeTitlePage: z.boolean().default(true),
  includePageNumbers: z.boolean().default(true),
  includeSceneNumbers: z.boolean().default(true),
  includeNotes: z.boolean().default(false),
  authorName: z.string().trim().max(120).optional(),
});

export const checkoutSchema = z.object({
  billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
});

export type CreateSceneInput = z.infer<typeof createSceneSchema>;
export type UpdateSceneInput = z.infer<typeof updateSceneSchema>;
export type ReorderScenesInput = z.infer<typeof reorderScenesSchema>;
export type CreateCharacterInput = z.infer<typeof createCharacterSchema>;
export type UpdateCharacterInput = z.infer<typeof updateCharacterSchema>;
export type CreateVersionInput = z.infer<typeof createVersionSchema>;
export type ExportPdfInput = z.infer<typeof exportPdfSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
