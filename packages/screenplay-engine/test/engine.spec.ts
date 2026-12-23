import { describe, expect, it } from 'vitest';
import {
  calculateStatistics,
  countGraphemes,
  countWords,
  extractCharacters,
  extractScenes,
  parseScreenplay,
  sliceGraphemes,
  validateScreenplay,
  type ScreenplayDocument,
} from '../src/index.js';

const sampleDoc: ScreenplayDocument = {
  type: 'doc',
  content: [
    {
      type: 'sceneHeading',
      attrs: { id: 'sc-1' },
      content: [{ type: 'text', text: 'പുറം. കൊച്ചി ബീച്ച് - രാത്രി' }],
    },
    {
      type: 'action',
      content: [{ type: 'text', text: 'കടൽത്തീരത്ത് ഒരു കാർ വന്ന് നിൽക്കുന്നു.' }],
    },
    {
      type: 'character',
      content: [{ type: 'text', text: 'അർജുൻ (V.O.)' }],
    },
    {
      type: 'parenthetical',
      content: [{ type: 'text', text: '(ശബ്ദം താഴ്ത്തി)' }],
    },
    {
      type: 'dialogue',
      content: [{ type: 'text', text: 'നീ എന്തിനാണ് ഇവിടെ വന്നത്? Wait for me.' }],
    },
    {
      type: 'sceneHeading',
      attrs: { id: 'sc-2' },
      content: [{ type: 'text', text: 'INT. ARJUN HOUSE - DAY' }],
    },
    {
      type: 'character',
      content: [{ type: 'text', text: 'അർജുൻ' }],
    },
    {
      type: 'dialogue',
      content: [{ type: 'text', text: 'എല്ലാം ശരിയാകും.' }],
    },
  ],
};

describe('screenplay-engine', () => {
  it('handles Malayalam grapheme segmentation without splitting conjuncts or chillus', () => {
    const chilluWord = 'അർജുൻ'; // UTF-16 length is 5, but 4 grapheme clusters: അ, ർ, ജു, ൻ
    const graphemes = countGraphemes(chilluWord);
    expect(chilluWord.length).toBe(5);
    expect(graphemes).toBe(4);
    expect(sliceGraphemes(chilluWord, 0, 3)).toBe('അർജു');
    expect(countWords('നീ എന്തിനാണ് ഇവിടെ വന്നത്? Wait for me.')).toBe(7);
  });

  it('parses and validates a structured screenplay document', () => {
    const parsed = parseScreenplay(sampleDoc);
    expect(parsed.content).toHaveLength(8);
    const validation = validateScreenplay(parsed);
    expect(validation.valid).toBe(true);
    expect(validation.issues).toHaveLength(0);
  });

  it('extracts Malayalam and English scenes with location and time of day', () => {
    const scenes = extractScenes(sampleDoc);
    expect(scenes).toHaveLength(2);
    expect(scenes[0]).toMatchObject({
      sceneNumber: 1,
      interiorExterior: 'പുറം',
      location: 'കൊച്ചി ബീച്ച്',
      timeOfDay: 'രാത്രി',
      characters: ['അർജുൻ'],
    });
    expect(scenes[1]).toMatchObject({
      sceneNumber: 2,
      interiorExterior: 'INT',
      location: 'ARJUN HOUSE',
      timeOfDay: 'DAY',
      characters: ['അർജുൻ'],
    });
  });

  it('normalizes character cues and counts appearances across scenes', () => {
    const characters = extractCharacters(sampleDoc);
    expect(characters).toHaveLength(1);
    expect(characters[0]).toEqual({
      name: 'അർജുൻ',
      dialogueCount: 2,
      sceneNumbers: [1, 2],
    });
  });

  it('calculates statistics accurately', () => {
    const stats = calculateStatistics(sampleDoc);
    expect(stats.sceneCount).toBe(2);
    expect(stats.characterCount).toBe(1);
    expect(stats.dialogueCount).toBe(2);
    expect(stats.actionCount).toBe(1);
    expect(stats.wordCount).toBeGreaterThan(15);
    expect(stats.estimatedPages).toBe(1);
  });
});
