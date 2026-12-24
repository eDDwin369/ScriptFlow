'use client';

interface ManglishSuggestionsProps {
  word: string;
  suggestions: string[];
  selectedIndex: number;
  position: { top: number; left: number } | null;
  onSelect: (suggestion: string) => void;
}

export function ManglishSuggestions({
  word,
  suggestions,
  selectedIndex,
  position,
  onSelect,
}: ManglishSuggestionsProps) {
  if (!position || suggestions.length === 0) return null;

  return (
    <div
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
      }}
      className="fixed z-50 min-w-[210px] overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg"
    >
      <div className="flex items-center justify-between border-b border-zinc-100 bg-paper px-3 py-1 text-[11px] text-zinc-500">
        <span>Manglish: {word}</span>
        <span className="font-malayalam">മലയാളം</span>
      </div>
      <ul className="py-1">
        {suggestions.map((item, idx) => (
          <li key={`${item}-${idx}`}>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(item);
              }}
              className={`flex w-full items-center justify-between px-3 py-1.5 text-left font-malayalam text-sm ${
                idx === selectedIndex
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-800 hover:bg-zinc-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <span>{item}</span>
                {item === word && (
                  <span
                    className={`rounded px-1 py-0.5 font-sans text-[9px] font-semibold uppercase ${
                      idx === selectedIndex
                        ? 'bg-zinc-700 text-zinc-200'
                        : 'bg-zinc-100 text-zinc-500'
                    }`}
                  >
                    EN
                  </span>
                )}
              </span>
              <span
                className={`ml-3 text-[10px] ${
                  idx === selectedIndex ? 'text-zinc-300' : 'text-zinc-400'
                }`}
              >
                {idx + 1}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="border-t border-zinc-100 bg-paper px-3 py-1 text-[10px] text-zinc-400">
        ↑↓ Move · Enter/Space Select · Esc Close
      </div>
    </div>
  );
}
