export type SupportedLanguage = 'ml' | 'en' | 'ml-en';

export type ProjectType =
  | 'feature_film'
  | 'short_film'
  | 'web_series'
  | 'documentary'
  | 'stage_play';

export type ProjectStatus = 'active' | 'archived';

export type PlanTier = 'free' | 'pro';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  avatarUrl: string | null;
  preferredLanguage: SupportedLanguage;
  preferredTemplate: string;
  writingExperience: string | null;
  onboardingCompleted: boolean;
  plan: PlanTier;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSummary {
  id: string;
  ownerId: string;
  title: string;
  description: string | null;
  projectType: ProjectType;
  status: ProjectStatus;
  scriptCount: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface ScriptSummary {
  id: string;
  projectId: string;
  title: string;
  language: SupportedLanguage;
  formatId: string;
  revision: number;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface ProjectDetail extends ProjectSummary {
  scripts: ScriptSummary[];
}

export interface ApiErrorResponse {
  statusCode: number;
  code: string;
  message: string;
  details?: Record<string, unknown>;
}
