import {
  SCREENPLAY_ELEMENT_TYPES,
  type ExtractedCharacter,
  type ExtractedScene,
  type ScreenplayDocument,
  type ScreenplayElementType,
  type ScreenplayMetadata,
  type ScreenplayNode,
  type ScreenplayStatistics,
  type ScreenplayTextNode,
  type ValidationIssue,
  type ValidationResult,
} from './types.js';
import { countGraphemes, countWords } from './unicode.js';

const ELEMENT_SET = new Set<string>(SCREENPLAY_ELEMENT_TYPES);

const INT_EXT_PREFIXES = [
  'INT./EXT.',
  'EXT./INT.',
  'INT/EXT',
  'I/E',
  'INT.',
  'EXT.',
  'INT',
  'EXT',
  'അകം/പുറം.',
  'പുറം/അകം.',
  'അകം/പുറം',
  'പുറം/അകം',
  'അകം.',
  'പുറം.',
  'അകം',
  'പുറം',
];

export function getNodeText(node: ScreenplayNode): string {
  if (!node.content || node.content.length === 0) return '';
  return node.content.map((child) => child.text ?? '').join('');
}

export function normalizeCharacterName(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function parseSceneHeading(heading: string): {
  interiorExterior: string | null;
  location: string | null;
  timeOfDay: string | null;
} {
  const trimmed = heading.trim();
  if (!trimmed) {
    return { interiorExterior: null, location: null, timeOfDay: null };
  }

  let interiorExterior: string | null = null;
  let rest = trimmed;

  const upper = trimmed.toUpperCase();
  for (const prefix of INT_EXT_PREFIXES) {
    if (
      trimmed.startsWith(prefix) ||
      upper.startsWith(prefix.toUpperCase())
    ) {
      interiorExterior = prefix.replace(/\.$/, '');
      rest = trimmed.slice(prefix.length).trim();
      if (rest.startsWith('.')) {
        rest = rest.slice(1).trim();
      }
      break;
    }
  }

  const dashIndex = rest.lastIndexOf(' - ');
  if (dashIndex !== -1) {
    const location = rest.slice(0, dashIndex).trim() || null;
    const timeOfDay = rest.slice(dashIndex + 3).trim() || null;
    return { interiorExterior, location, timeOfDay };
  }

  return {
    interiorExterior,
    location: rest || null,
    timeOfDay: null,
  };
}

export function parseScreenplay(input: unknown): ScreenplayDocument {
  if (!input || typeof input !== 'object') {
    throw new Error('Invalid screenplay document: expected an object.');
  }

  const record = input as Record<string, unknown>;
  if (record.type !== 'doc' || !Array.isArray(record.content)) {
    throw new Error('Invalid screenplay document: expected { type: "doc", content: [] }.');
  }

  const nodes: ScreenplayNode[] = record.content.map((rawNode, index) => {
    if (!rawNode || typeof rawNode !== 'object') {
      throw new Error(`Invalid node at index ${index}`);
    }
    const nodeRecord = rawNode as Record<string, unknown>;
    const type = nodeRecord.type;
    if (typeof type !== 'string' || !ELEMENT_SET.has(type)) {
      throw new Error(`Unsupported screenplay element type at index ${index}: ${String(type)}`);
    }

    const textContent: ScreenplayTextNode[] = Array.isArray(nodeRecord.content)
      ? nodeRecord.content
          .filter(
            (child): child is Record<string, unknown> =>
              Boolean(child && typeof child === 'object' && (child as Record<string, unknown>).type === 'text'),
          )
          .map((child) => ({
            type: 'text' as const,
            text: typeof child.text === 'string' ? child.text : '',
            ...(Array.isArray(child.marks) ? { marks: child.marks as ScreenplayTextNode['marks'] } : {}),
          }))
      : [];

    return {
      type: type as ScreenplayElementType,
      ...(nodeRecord.attrs && typeof nodeRecord.attrs === 'object'
        ? { attrs: nodeRecord.attrs as ScreenplayNode['attrs'] }
        : {}),
      content: textContent,
    };
  });

  return {
    type: 'doc',
    content: nodes,
  };
}

export function validateScreenplay(document: ScreenplayDocument): ValidationResult {
  const issues: ValidationIssue[] = [];

  if (document.content.length === 0) {
    issues.push({
      index: 0,
      code: 'EMPTY_DOCUMENT',
      message: 'Screenplay document must contain at least one element.',
    });
  }

  document.content.forEach((node, index) => {
    if (!ELEMENT_SET.has(node.type)) {
      issues.push({
        index,
        code: 'INVALID_ELEMENT_TYPE',
        message: `Unsupported element type: ${node.type}`,
      });
    }

    if (node.type === 'parenthetical') {
      const prev = document.content[index - 1];
      if (!prev || (prev.type !== 'character' && prev.type !== 'dialogue')) {
        issues.push({
          index,
          code: 'ORPHAN_PARENTHETICAL',
          message: 'Parenthetical should follow a Character or Dialogue element.',
        });
      }
    }
  });

  return {
    valid: issues.length === 0,
    issues,
  };
}

export function extractScenes(document: ScreenplayDocument): ExtractedScene[] {
  const scenes: ExtractedScene[] = [];
  let currentScene: ExtractedScene | null = null;

  document.content.forEach((node, index) => {
    if (node.type === 'sceneHeading') {
      const heading = getNodeText(node).trim();
      const parsed = parseSceneHeading(heading);
      const sceneNumber = scenes.length + 1;
      currentScene = {
        id: node.attrs?.id ?? `scene-${sceneNumber}`,
        sceneNumber,
        nodeIndex: index,
        heading: heading || `SCENE ${sceneNumber}`,
        interiorExterior: parsed.interiorExterior,
        location: parsed.location,
        timeOfDay: parsed.timeOfDay,
        characters: [],
      };
      scenes.push(currentScene);
      return;
    }

    if (node.type === 'character' && currentScene) {
      const charName = normalizeCharacterName(getNodeText(node));
      if (charName && !currentScene.characters.includes(charName)) {
        currentScene.characters.push(charName);
      }
    }
  });

  return scenes;
}

export function extractCharacters(document: ScreenplayDocument): ExtractedCharacter[] {
  const map = new Map<
    string,
    { name: string; dialogueCount: number; sceneNumbers: Set<number> }
  >();

  let currentSceneNumber = 0;

  for (const node of document.content) {
    if (node.type === 'sceneHeading') {
      currentSceneNumber += 1;
      continue;
    }

    if (node.type === 'character') {
      const name = normalizeCharacterName(getNodeText(node));
      if (!name) continue;

      const key = name.toLocaleLowerCase();
      let entry = map.get(key);
      if (!entry) {
        entry = {
          name,
          dialogueCount: 0,
          sceneNumbers: new Set<number>(),
        };
        map.set(key, entry);
      }
      entry.dialogueCount += 1;
      if (currentSceneNumber > 0) {
        entry.sceneNumbers.add(currentSceneNumber);
      }
    }
  }

  return Array.from(map.values())
    .map((entry) => ({
      name: entry.name,
      dialogueCount: entry.dialogueCount,
      sceneNumbers: Array.from(entry.sceneNumbers).sort((a, b) => a - b),
    }))
    .sort((a, b) => b.dialogueCount - a.dialogueCount);
}

export function calculateStatistics(
  document: ScreenplayDocument,
): ScreenplayStatistics {
  let wordCount = 0;
  let graphemeCount = 0;
  let sceneCount = 0;
  let dialogueCount = 0;
  let actionCount = 0;

  for (const node of document.content) {
    const text = getNodeText(node);
    wordCount += countWords(text);
    graphemeCount += countGraphemes(text);

    if (node.type === 'sceneHeading') sceneCount += 1;
    if (node.type === 'dialogue') dialogueCount += 1;
    if (node.type === 'action') actionCount += 1;
  }

  const characters = extractCharacters(document);
  // Rough screenplay density estimate (~180 words per A4 Malayalam/mixed page)
  const estimatedPages = Math.max(1, Math.ceil(wordCount / 180));
  const estimatedRuntimeMinutes = estimatedPages;

  return {
    wordCount,
    graphemeCount,
    sceneCount,
    characterCount: characters.length,
    dialogueCount,
    actionCount,
    estimatedPages: wordCount === 0 ? 0 : estimatedPages,
    estimatedRuntimeMinutes: wordCount === 0 ? 0 : estimatedRuntimeMinutes,
  };
}

export function getScreenplayMetadata(
  document: ScreenplayDocument,
): ScreenplayMetadata {
  return {
    scenes: extractScenes(document),
    characters: extractCharacters(document),
    statistics: calculateStatistics(document),
  };
}
