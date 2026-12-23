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

export interface ScriptDetail extends ScriptSummary {
  content: Record<string, unknown>;
}

export interface SaveScriptContentResponse {
  id: string;
  revision: number;
  wordCount: number;
  updatedAt: string;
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

export interface SceneItem {
  id: string;
  scriptId: string;
  nodeId: string;
  sceneNumber: number;
  heading: string;
  location: string | null;
  interiorExterior: string | null;
  timeOfDay: string | null;
  summary: string | null;
  sortOrder: number;
}

export interface CharacterItem {
  id: string;
  projectId: string;
  name: string;
  aliases: string[];
  age: string | null;
  description: string | null;
  characterArc: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScriptVersionSummary {
  id: string;
  scriptId: string;
  versionNumber: number;
  description: string | null;
  createdBy: string | null;
  createdAt: string;
}

export interface ScriptVersionDetail extends ScriptVersionSummary {
  contentSnapshot: Record<string, unknown>;
}

export interface ExportRecord {
  id: string;
  scriptId: string;
  fileType: 'pdf' | 'docx';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  revision: number;
  createdAt: string;
}

export interface EntitlementLimits {
  plan: PlanTier;
  maxActiveProjects: number | null;
  versionRetentionDays: number | null;
  advancedExport: boolean;
  customTemplates: boolean;
}
