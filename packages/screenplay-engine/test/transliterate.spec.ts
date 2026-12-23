import { describe, expect, it } from 'vitest';
import {
  getManglishSuggestions,
  transliterateManglish,
} from '../src/transliterate.js';

describe('Manglish transliteration & suggestions', () => {
  it('transliterates common Malayalam words and chillus', () => {
    expect(transliterateManglish('kaTal')).toBe('കടൽ');
    expect(transliterateManglish('namaskaaram')).toBe('നമസ്കാരം');
    expect(transliterateManglish('avan')).toBe('അവൻ');
  });

  it('returns ranked Malayalam suggestions for screenplay and conversational Manglish', () => {
    const puram = getManglishSuggestions('puram');
    expect(puram).toContain('പുറം.');
    expect(puram).toContain('പുറം');

    const arjun = getManglishSuggestions('arjun');
    expect(arjun[0]).toBe('അർജുൻ');

    const kadal = getManglishSuggestions('kadal');
    expect(kadal).toContain('കടൽ');
  });

  it('returns empty suggestions for non-ASCII or empty input', () => {
    expect(getManglishSuggestions('')).toEqual([]);
    expect(getManglishSuggestions('കടൽ')).toEqual([]);
  });
});
