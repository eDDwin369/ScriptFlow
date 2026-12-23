const graphemeSegmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('ml', { granularity: 'grapheme' })
    : null;

const wordSegmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('ml', { granularity: 'word' })
    : null;

/**
 * Splits text into Unicode grapheme clusters so Malayalam conjuncts,
 * chillus, and vowel signs are never broken mid-cluster.
 */
export function splitGraphemes(text: string): string[] {
  if (!text) return [];
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

export function countGraphemes(text: string): number {
  return splitGraphemes(text).length;
}

export function sliceGraphemes(text: string, start: number, end?: number): string {
  return splitGraphemes(text).slice(start, end).join('');
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;

  if (wordSegmenter) {
    let count = 0;
    for (const seg of wordSegmenter.segment(trimmed)) {
      if (seg.isWordLike) {
        count += 1;
      }
    }
    return count;
  }

  return trimmed.split(/\s+/).filter(Boolean).length;
}
