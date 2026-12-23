import type { ScreenplayElementType } from '@scriptflow/screenplay-engine';

export interface ElementFormatRule {
  widthPercent: number;
  marginLeftMm: number;
  marginRightMm: number;
  textAlign: 'left' | 'center' | 'right';
  bold: boolean;
  italic?: boolean;
  uppercase: boolean;
  spaceBeforePt: number;
  spaceAfterPt: number;
  keepWithNext: boolean;
}

export interface FormatConfig {
  id: string;
  name: string;
  pageSize: 'A4' | 'LETTER';
  fontFamily: string;
  fontSizePt: number;
  lineHeight: number;
  marginsMm: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  elements: Record<ScreenplayElementType, ElementFormatRule>;
}

export interface RenderExportOptions {
  title: string;
  authorName?: string;
  pageSize?: 'A4' | 'LETTER';
  fontFamily?: string;
  fontSizePt?: number;
  includeTitlePage?: boolean;
  includePageNumbers?: boolean;
  includeSceneNumbers?: boolean;
  includeNotes?: boolean;
}

export const MALAYALAM_FILM_TEMPLATE: FormatConfig = {
  id: 'malayalam-film-v1',
  name: 'Malayalam Film Screenplay',
  pageSize: 'A4',
  fontFamily: 'Noto Sans Malayalam',
  fontSizePt: 12,
  lineHeight: 1.5,
  marginsMm: {
    top: 24,
    bottom: 24,
    left: 30,
    right: 22,
  },
  elements: {
    sceneHeading: {
      widthPercent: 100,
      marginLeftMm: 0,
      marginRightMm: 0,
      textAlign: 'left',
      bold: true,
      uppercase: true,
      spaceBeforePt: 18,
      spaceAfterPt: 8,
      keepWithNext: true,
    },
    action: {
      widthPercent: 100,
      marginLeftMm: 0,
      marginRightMm: 0,
      textAlign: 'left',
      bold: false,
      uppercase: false,
      spaceBeforePt: 6,
      spaceAfterPt: 8,
      keepWithNext: false,
    },
    character: {
      widthPercent: 55,
      marginLeftMm: 35,
      marginRightMm: 20,
      textAlign: 'center',
      bold: true,
      uppercase: true,
      spaceBeforePt: 12,
      spaceAfterPt: 2,
      keepWithNext: true,
    },
    parenthetical: {
      widthPercent: 48,
      marginLeftMm: 40,
      marginRightMm: 25,
      textAlign: 'center',
      bold: false,
      italic: true,
      uppercase: false,
      spaceBeforePt: 1,
      spaceAfterPt: 2,
      keepWithNext: true,
    },
    dialogue: {
      widthPercent: 72,
      marginLeftMm: 22,
      marginRightMm: 22,
      textAlign: 'left',
      bold: false,
      uppercase: false,
      spaceBeforePt: 2,
      spaceAfterPt: 10,
      keepWithNext: false,
    },
    transition: {
      widthPercent: 100,
      marginLeftMm: 0,
      marginRightMm: 0,
      textAlign: 'right',
      bold: true,
      uppercase: true,
      spaceBeforePt: 12,
      spaceAfterPt: 12,
      keepWithNext: false,
    },
    shot: {
      widthPercent: 100,
      marginLeftMm: 0,
      marginRightMm: 0,
      textAlign: 'left',
      bold: true,
      uppercase: true,
      spaceBeforePt: 10,
      spaceAfterPt: 4,
      keepWithNext: true,
    },
    note: {
      widthPercent: 95,
      marginLeftMm: 4,
      marginRightMm: 4,
      textAlign: 'left',
      bold: false,
      italic: true,
      uppercase: false,
      spaceBeforePt: 6,
      spaceAfterPt: 6,
      keepWithNext: false,
    },
  },
};

export const STANDARD_FEATURE_TEMPLATE: FormatConfig = {
  ...MALAYALAM_FILM_TEMPLATE,
  id: 'standard-feature-v1',
  name: 'Standard Feature Screenplay',
  lineHeight: 1.4,
};

export const FORMAT_TEMPLATES: Record<string, FormatConfig> = {
  [MALAYALAM_FILM_TEMPLATE.id]: MALAYALAM_FILM_TEMPLATE,
  [STANDARD_FEATURE_TEMPLATE.id]: STANDARD_FEATURE_TEMPLATE,
};

export function getFormatTemplate(formatId: string): FormatConfig {
  return FORMAT_TEMPLATES[formatId] ?? MALAYALAM_FILM_TEMPLATE;
}
