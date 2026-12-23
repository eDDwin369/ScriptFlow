export type ScreenplayElementType =
  | 'sceneHeading'
  | 'action'
  | 'character'
  | 'dialogue'
  | 'parenthetical'
  | 'transition'
  | 'shot'
  | 'note';

export const SCREENPLAY_ELEMENT_TYPES: readonly ScreenplayElementType[] = [
  'sceneHeading',
  'action',
  'character',
  'dialogue',
  'parenthetical',
  'transition',
  'shot',
  'note',
] as const;

export interface ScreenplayTextMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface ScreenplayTextNode {
  type: 'text';
  text: string;
  marks?: ScreenplayTextMark[];
}

export interface ScreenplayNode {
  type: ScreenplayElementType;
  attrs?: {
    id?: string;
    sceneNumber?: number;
  };
  content?: ScreenplayTextNode[];
}

export interface ScreenplayDocument {
  type: 'doc';
  content: ScreenplayNode[];
}

export interface ValidationIssue {
  index: number;
  code: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

export interface ExtractedScene {
  id: string;
  sceneNumber: number;
  nodeIndex: number;
  heading: string;
  interiorExterior: string | null;
  location: string | null;
  timeOfDay: string | null;
  characters: string[];
}

export interface ExtractedCharacter {
  name: string;
  dialogueCount: number;
  sceneNumbers: number[];
}

export interface ScreenplayStatistics {
  wordCount: number;
  graphemeCount: number;
  sceneCount: number;
  characterCount: number;
  dialogueCount: number;
  actionCount: number;
  estimatedPages: number;
  estimatedRuntimeMinutes: number;
}

export interface ScreenplayMetadata {
  scenes: ExtractedScene[];
  characters: ExtractedCharacter[];
  statistics: ScreenplayStatistics;
}

export const DEFAULT_ENTER_TRANSITIONS: Record<
  ScreenplayElementType,
  ScreenplayElementType
> = {
  sceneHeading: 'action',
  action: 'action',
  character: 'dialogue',
  dialogue: 'action',
  parenthetical: 'dialogue',
  transition: 'sceneHeading',
  shot: 'action',
  note: 'note',
};
