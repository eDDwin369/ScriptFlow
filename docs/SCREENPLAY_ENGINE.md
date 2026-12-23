# ScriptFlow — Screenplay Engine Specification

## 1. Purpose

`@scriptflow/screenplay-engine` is a pure, framework-agnostic TypeScript package responsible for screenplay document modeling, validation, metadata extraction, statistics, localization helpers, and HTML export rendering.

It has **zero** runtime dependencies on React, Next.js, Tiptap UI, or NestJS.

---

## 2. Document Schema

A screenplay document is a ProseMirror-compatible JSON tree:

```typescript
export type ScreenplayElementType =
  | 'sceneHeading'
  | 'action'
  | 'character'
  | 'dialogue'
  | 'parenthetical'
  | 'transition'
  | 'shot'
  | 'note';

export interface ScreenplayNode {
  type: ScreenplayElementType;
  attrs?: {
    id?: string;
    sceneNumber?: number;
  };
  content?: Array<{
    type: 'text';
    text: string;
    marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  }>;
}

export interface ScreenplayDocument {
  type: 'doc';
  content: ScreenplayNode[];
}
```

---

## 3. Core Public API

```typescript
parseScreenplay(document: unknown): ScreenplayDocument
validateScreenplay(document: ScreenplayDocument): ValidationResult
extractScenes(document: ScreenplayDocument): ExtractedScene[]
extractCharacters(document: ScreenplayDocument): ExtractedCharacter[]
calculateStatistics(document: ScreenplayDocument): ScreenplayStatistics
getScreenplayMetadata(document: ScreenplayDocument): ScreenplayMetadata
renderScreenplay(document: ScreenplayDocument, formatConfig: FormatConfig): string
```

---

## 4. Malayalam Unicode & Grapheme Safety

1. **UTF-8 Only**: All text is stored as standard UTF-8 Unicode. Legacy ASCII Malayalam encodings (e.g., ML-TTKarthika) are never used.
2. **Grapheme Segmentation**: Word/character counting, truncation, and uppercase/normalization helpers must use `Intl.Segmenter('ml', { granularity: 'grapheme' })` so conjuncts (കൂട്ടക്ഷരങ്ങൾ), chillus (ചില്ലക്ഷരങ്ങൾ: ൻ, ർ, ൽ, ൾ, ൺ), and vowel signs (ചിഹ്നങ്ങൾ) are never split mid-cluster.
3. **Bilingual Support**: Scene heading parsers recognize both English (`INT.`, `EXT.`, `INT./EXT.`) and Malayalam (`അകം.`, `പുറം.`, `അകം/പുറം.`) prefixes, as well as mixed-language character names and dialogue.
4. **IME Composition**: The companion `@scriptflow/editor-extensions` package must check `view.composing` (and `compositionstart` / `compositionend`) before executing any automatic element conversion or keyboard shortcut mutation.

---

## 5. Formatting Configuration (`@scriptflow/formatting-engine`)

Default template: **`malayalam-film-v1` (Malayalam Film Screenplay)**

Configurable properties:
- `pageSize`: `'A4'` (default) | `'LETTER'`
- `fontFamily`: `'Noto Sans Malayalam', sans-serif` (with options for `Manjari`, `Noto Serif Malayalam`)
- `fontSizePt`: `12` (adjustable for Malayalam glyph density)
- `lineHeight`: `1.45`
- `marginsMm`: `{ top: 25, bottom: 25, left: 32, right: 25 }`
- `elements`: per-element `widthPercent`, `marginLeftMm`, `marginRightMm`, `textAlign`, `bold`, `uppercase`, `spaceBeforePt`, `spaceAfterPt`, `keepWithNext`.
