const VOWEL_INDEPENDENT: Record<string, string> = {
  a: 'അ',
  aa: 'ആ',
  A: 'ആ',
  i: 'ഇ',
  ii: 'ഈ',
  ee: 'ഈ',
  I: 'ഈ',
  u: 'ഉ',
  uu: 'ഊ',
  oo: 'ഊ',
  U: 'ഊ',
  R: 'ഋ',
  e: 'എ',
  E: 'ഏ',
  ae: 'ഏ',
  ai: 'ഐ',
  o: 'ഒ',
  O: 'ഓ',
  au: 'ഔ',
  ou: 'ഔ',
};

const VOWEL_SIGN: Record<string, string> = {
  a: '',
  aa: 'ാ',
  A: 'ാ',
  i: 'ി',
  ii: 'ീ',
  ee: 'ീ',
  I: 'ീ',
  u: 'ു',
  uu: 'ൂ',
  oo: 'ൂ',
  U: 'ൂ',
  R: 'ൃ',
  e: 'െ',
  E: 'േ',
  ae: 'േ',
  ai: 'ൈ',
  o: 'ൊ',
  O: 'ോ',
  au: 'ൗ',
  ou: 'ൗ',
};

const CONSONANTS: Record<string, string> = {
  k: 'ക',
  kh: 'ഖ',
  g: 'ഗ',
  gh: 'ഘ',
  ng: 'ങ',
  ch: 'ച',
  c: 'ച',
  chh: 'ഛ',
  j: 'ജ',
  jh: 'ഝ',
  nj: 'ഞ',
  T: 'ട',
  Th: 'ഠ',
  D: 'ഡ',
  Dh: 'ഢ',
  N: 'ണ',
  th: 'ത',
  thh: 'ഥ',
  d: 'ദ',
  dh: 'ധ',
  n: 'ന',
  t: 'ത',
  p: 'പ',
  ph: 'ഫ',
  f: 'ഫ',
  b: 'ബ',
  bh: 'ഭ',
  m: 'മ',
  y: 'യ',
  r: 'ര',
  l: 'ല',
  v: 'വ',
  w: 'വ',
  sh: 'ശ',
  S: 'ഷ',
  s: 'സ',
  h: 'ഹ',
  L: 'ള',
  zh: 'ഴ',
  Z: 'ഴ',
  rr: 'റ',
};

const CHILLU_ENDINGS: Record<string, string> = {
  n: 'ൻ',
  N: 'ൺ',
  r: 'ർ',
  l: 'ൽ',
  L: 'ൾ',
  k: 'ൿ',
};

const VIRAMA = '്';
const ANUSVARA = 'ം';

const VOWEL_KEYS = Object.keys(VOWEL_INDEPENDENT).sort(
  (a, b) => b.length - a.length,
);
const CONSONANT_KEYS = Object.keys(CONSONANTS).sort(
  (a, b) => b.length - a.length,
);

// Curated high-frequency Malayalam screenplay & conversational vocabulary
const SCREENPLAY_LEXICON: Array<[string, string[]]> = [
  ['puram', ['പുറം.', 'പുറം']],
  ['akam', ['അകം.', 'അകം']],
  ['rathri', ['രാത്രി']],
  ['raathri', ['രാത്രി']],
  ['pakal', ['പകൽ']],
  ['vaikitt', ['വൈകിട്ട്']],
  ['ravile', ['രാവിലെ']],
  ['kochi', ['കൊച്ചി']],
  ['beach', ['ബീച്ച്']],
  ['bullet', ['ബുള്ളറ്റ്']],
  ['bullets', ['ബുള്ളറ്റ്സ്']],
  ['veedu', ['വീട്']],
  ['veettil', ['വീട്ടിൽ']],
  ['arjun', ['അർജുൻ']],
  ['kadal', ['കടൽ']],
  ['kadaltheeram', ['കടൽത്തീരം']],
  ['namaskaram', ['നമസ്കാരം']],
  ['entha', ['എന്താ', 'എന്താണ്']],
  ['enthanu', ['എന്താണ്']],
  ['enthinu', ['എന്തിന്']],
  ['evide', ['എവിടെ']],
  ['engane', ['എങ്ങനെ']],
  ['eppol', ['എപ്പോൾ']],
  ['aaranu', ['ആരാണ്']],
  ['njan', ['ഞാൻ']],
  ['nee', ['നീ']],
  ['avan', ['അവൻ']],
  ['aval', ['അവൾ']],
  ['avar', ['അവർ']],
  ['nammal', ['നമ്മൾ']],
  ['ivide', ['ഇവിടെ']],
  ['avide', ['അവിടെ']],
  ['innu', ['ഇന്ന്']],
  ['innale', ['ഇന്നലെ']],
  ['nale', ['നാളെ']],
  ['ippol', ['ഇപ്പോൾ']],
  ['pinne', ['പിന്നെ']],
  ['pakshe', ['പക്ഷേ']],
  ['athu', ['അത്']],
  ['ithu', ['ഇത്']],
  ['oru', ['ഒരു']],
  ['ellaam', ['എല്ലാം']],
  ['ellam', ['എല്ലാം']],
  ['shari', ['ശരി']],
  ['shariyakum', ['ശരിയാകും']],
  ['varunnu', ['വരുന്നു']],
  ['pokunnu', ['പോകുന്നു']],
  ['parayunnu', ['പറയുന്നു']],
  ['nokkunnu', ['നോക്കുന്നു']],
  ['nilkkunnu', ['നിൽക്കുന്നു']],
  ['irikkunnu', ['ഇരിക്കുന്നു']],
  ['nadakkunnu', ['നടക്കുന്നു']],
  ['chirikkunnu', ['ചിരിക്കുന്നു']],
  ['karayunnu', ['കരയുന്നു']],
  ['samshayam', ['സംശയം']],
  ['sneham', ['സ്നേഹം']],
  ['duhkham', ['ദുഃഖം']],
  ['santhosham', ['സന്തോഷം']],
  ['mazha', ['മഴ']],
  ['kaattu', ['കാറ്റ്']],
  ['shabdam', ['ശബ്ദം']],
  ['thaazhthi', ['താഴ്ത്തി']],
];

function matchPrefix(input: string, index: number, keys: string[]): string | null {
  for (const key of keys) {
    if (input.startsWith(key, index)) {
      return key;
    }
  }
  return null;
}

/**
 * Phonetic Manglish -> Malayalam Unicode transliterator.
 */
export function transliterateManglish(
  input: string,
  options: { useChilluEnding?: boolean } = {},
): string {
  const { useChilluEnding = true } = options;
  if (!input) return '';

  let result = '';
  let i = 0;

  while (i < input.length) {
    const ch = input[i]!;

    // Handle trailing 'm' as anusvara after a vowel or consonant+vowel
    if (ch === 'm' && (i === input.length - 1 || !/[a-zA-Z]/.test(input[i + 1]!))) {
      if (result.length > 0 && !result.endsWith(VIRAMA)) {
        result += ANUSVARA;
        i += 1;
        continue;
      }
    }

    const consKey = matchPrefix(input, i, CONSONANT_KEYS);
    if (consKey) {
      const consChar = CONSONANTS[consKey]!;
      i += consKey.length;

      // Doubled consonant (e.g., kk -> ക്ക, tt -> റ്റ / ത്ത)
      if (input.startsWith(consKey, i)) {
        result += consChar + VIRAMA;
        continue;
      }

      // Check for following vowel
      const vowelKey = matchPrefix(input, i, VOWEL_KEYS);
      if (vowelKey) {
        result += consChar + VOWEL_SIGN[vowelKey]!;
        i += vowelKey.length;
        continue;
      }

      // Check if followed by another consonant (conjunct)
      const nextCons = matchPrefix(input, i, CONSONANT_KEYS);
      if (nextCons) {
        result += consChar + VIRAMA;
        continue;
      }

      // End of word consonant
      if (i === input.length && useChilluEnding && CHILLU_ENDINGS[consKey]) {
        result += CHILLU_ENDINGS[consKey]!;
      } else {
        result += consChar + VIRAMA;
      }
      continue;
    }

    const vowelKey = matchPrefix(input, i, VOWEL_KEYS);
    if (vowelKey) {
      result += VOWEL_INDEPENDENT[vowelKey]!;
      i += vowelKey.length;
      continue;
    }

    // Pass through punctuation/numbers untouched
    result += ch;
    i += 1;
  }

  return result;
}

/**
 * Returns ranked Malayalam word suggestions for a Manglish word.
 */
export function getManglishSuggestions(word: string, limit = 5): string[] {
  const clean = word.trim();
  if (!clean || !/^[a-zA-Z]+$/.test(clean)) {
    return [];
  }

  const lower = clean.toLowerCase();
  const suggestions = new Set<string>();

  // 1. Exact or prefix matches from screenplay lexicon
  for (const [key, forms] of SCREENPLAY_LEXICON) {
    if (key === lower) {
      for (const f of forms) suggestions.add(f);
    }
  }
  for (const [key, forms] of SCREENPLAY_LEXICON) {
    if (key.startsWith(lower) && key !== lower) {
      for (const f of forms) suggestions.add(f);
    }
  }

  // 2. Algorithmic phonetic transliteration (chillu + virama variants)
  const primary = transliterateManglish(clean, { useChilluEnding: true });
  if (primary) suggestions.add(primary);

  const lowerPrimary = transliterateManglish(lower, { useChilluEnding: true });
  if (lowerPrimary) suggestions.add(lowerPrimary);

  const withVirama = transliterateManglish(clean, { useChilluEnding: false });
  if (withVirama && withVirama !== primary) {
    suggestions.add(withVirama);
  }

  // Retroflex / alveolar variant if word contains 't', 'd', 'n', 'l'
  if (/[tdnl]/.test(lower)) {
    const retroflex = transliterateManglish(
      lower.replace(/t/g, 'T').replace(/d/g, 'D').replace(/n/g, 'N').replace(/l/g, 'L'),
      { useChilluEnding: true },
    );
    if (retroflex) suggestions.add(retroflex);
  }

  return Array.from(suggestions).slice(0, limit);
}
