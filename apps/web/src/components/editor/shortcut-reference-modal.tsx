'use client';

import { Keyboard, X } from 'lucide-react';

interface ShortcutReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

const ELEMENT_SHORTCUTS = [
  { label: 'Scene Heading', win: 'Ctrl + Alt + 1', mac: '⌘ + ⌥ + 1' },
  { label: 'Action', win: 'Ctrl + Alt + 2', mac: '⌘ + ⌥ + 2' },
  { label: 'Character', win: 'Ctrl + Alt + 3', mac: '⌘ + ⌥ + 3' },
  { label: 'Dialogue', win: 'Ctrl + Alt + 4', mac: '⌘ + ⌥ + 4' },
  { label: 'Parenthetical', win: 'Ctrl + Alt + 5', mac: '⌘ + ⌥ + 5' },
  { label: 'Transition', win: 'Ctrl + Alt + 6', mac: '⌘ + ⌥ + 6' },
  { label: 'Shot', win: 'Ctrl + Alt + 7', mac: '⌘ + ⌥ + 7' },
  { label: 'Note', win: 'Ctrl + Alt + 8', mac: '⌘ + ⌥ + 8' },
];

const ENTER_RULES = [
  ['Scene Heading', 'Action'],
  ['Action', 'Action'],
  ['Character', 'Dialogue'],
  ['Dialogue', 'Action'],
  ['Parenthetical', 'Dialogue'],
  ['Transition', 'Scene Heading'],
  ['Shot', 'Action'],
  ['Note', 'Note'],
];

export function ShortcutReferenceModal({
  open,
  onClose,
}: ShortcutReferenceModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-zinc-700" />
            <h2 className="font-serif text-lg font-medium text-zinc-900">
              Keyboard Shortcuts &amp; Formatting Flow
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-500 hover:bg-zinc-100"
            aria-label="Close shortcut reference"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Element Shortcuts
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs">
              {ELEMENT_SHORTCUTS.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between border-b border-zinc-100 pb-1.5"
                >
                  <span className="font-medium text-zinc-800">{item.label}</span>
                  <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-700">
                    {item.win} / {item.mac}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Automatic Enter Transitions
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs">
              {ENTER_RULES.map(([from, to]) => (
                <li
                  key={from}
                  className="flex items-center justify-between border-b border-zinc-100 pb-1.5"
                >
                  <span className="text-zinc-700">{from}</span>
                  <span className="font-medium text-zinc-900">→ {to}</span>
                </li>
              ))}
            </ul>

            <h3 className="mt-5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Navigation &amp; Cycling
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-zinc-700">
              <li className="flex justify-between">
                <span>Cycle element forward</span>
                <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px]">
                  Tab
                </kbd>
              </li>
              <li className="flex justify-between">
                <span>Cycle element backward</span>
                <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px]">
                  Shift + Tab
                </kbd>
              </li>
              <li className="flex justify-between">
                <span>Toggle English / Manglish</span>
                <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px]">
                  F9 or Ctrl + M
                </kbd>
              </li>
              <li className="flex justify-between">
                <span>Undo / Redo</span>
                <kbd className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px]">
                  Ctrl + Z / Ctrl + Y
                </kbd>
              </li>
            </ul>
          </div>
        </div>

        <p className="mt-5 rounded-md border border-zinc-200 bg-paper px-3.5 py-2.5 text-xs text-zinc-600">
          <strong>Malayalam IME Safe:</strong> Shortcuts automatically pause while
          a Malayalam input composition is active so your conjuncts and chillus
          are never interrupted.
        </p>
      </div>
    </div>
  );
}
