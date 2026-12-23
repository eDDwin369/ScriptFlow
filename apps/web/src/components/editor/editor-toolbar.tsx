'use client';

import {
  canRedoScreenplay,
  canUndoScreenplay,
  redoScreenplay,
  setScreenplayElement,
  undoScreenplay,
} from '@scriptflow/editor-extensions';
import type { ScreenplayElementType } from '@scriptflow/screenplay-engine';
import type { Editor } from '@tiptap/react';
import {
  Camera,
  Check,
  Clapperboard,
  FileDown,
  FileText,
  Keyboard,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  PanelRight,
  Redo2,
  Save,
  StickyNote,
  Undo2,
  User,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useState } from 'react';
import { useEditorStore } from '@/stores/editor-store';
import { ShortcutReferenceModal } from './shortcut-reference-modal';

interface ElementOption {
  type: ScreenplayElementType;
  label: string;
  shortcut: string;
  icon: typeof Clapperboard;
}

const ELEMENT_OPTIONS: ElementOption[] = [
  { type: 'sceneHeading', label: 'Scene', shortcut: 'Ctrl+Alt+1', icon: Clapperboard },
  { type: 'action', label: 'Action', shortcut: 'Ctrl+Alt+2', icon: FileText },
  { type: 'character', label: 'Character', shortcut: 'Ctrl+Alt+3', icon: User },
  { type: 'dialogue', label: 'Dialogue', shortcut: 'Ctrl+Alt+4', icon: MessageSquare },
  { type: 'parenthetical', label: 'Paren', shortcut: 'Ctrl+Alt+5', icon: MessageSquare },
  { type: 'transition', label: 'Transition', shortcut: 'Ctrl+Alt+6', icon: FileText },
  { type: 'shot', label: 'Shot', shortcut: 'Ctrl+Alt+7', icon: Camera },
  { type: 'note', label: 'Note', shortcut: 'Ctrl+Alt+8', icon: StickyNote },
];

interface EditorToolbarProps {
  editor: Editor | null;
  onManualSave: () => void;
  onOpenExport?: () => void;
  isDictating?: boolean;
  onToggleDictation?: () => void;
}

export function EditorToolbar({
  editor,
  onManualSave,
  onOpenExport,
  isDictating = false,
  onToggleDictation,
}: EditorToolbarProps) {
  const {
    activeElement,
    zoom,
    pageView,
    focusMode,
    rightSidebarOpen,
    saveStatus,
    manglishEnabled,
    setZoom,
    togglePageView,
    toggleFocusMode,
    toggleRightSidebar,
    toggleManglish,
  } = useEditorStore();

  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const activeMeta =
    ELEMENT_OPTIONS.find((item) => item.type === activeElement) ??
    ELEMENT_OPTIONS[1]!;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-white px-4 py-2">
      {/* Undo / Redo + Element Switchers */}
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => editor && undoScreenplay(editor)}
          disabled={!canUndoScreenplay(editor)}
          title="Undo (Ctrl+Z)"
          className="rounded p-1.5 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => editor && redoScreenplay(editor)}
          disabled={!canRedoScreenplay(editor)}
          title="Redo (Ctrl+Y)"
          className="rounded p-1.5 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <div className="mx-1.5 h-5 w-px bg-zinc-200" />

        {ELEMENT_OPTIONS.map((item) => {
          const Icon = item.icon;
          const isActive = activeElement === item.type;
          return (
            <button
              key={item.type}
              type="button"
              title={`${item.label} (${item.shortcut})`}
              onClick={() => {
                if (editor) {
                  setScreenplayElement(editor, item.type);
                }
              }}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Right controls: Active badge, Zoom, View, Save, Export */}
      <div className="flex items-center gap-2">
        <span className="hidden rounded bg-zinc-100 px-2 py-1 text-[11px] font-medium text-zinc-700 md:inline-block">
          {activeMeta.label} · {activeMeta.shortcut}
        </span>

        <div className="flex items-center rounded border border-zinc-200 bg-paper px-1">
          <button
            type="button"
            onClick={() => setZoom(zoom - 0.1)}
            className="p-1 text-zinc-600 hover:text-zinc-900"
            title="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="px-1.5 text-xs font-medium text-zinc-700">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom(zoom + 0.1)}
            className="p-1 text-zinc-600 hover:text-zinc-900"
            title="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={togglePageView}
          className={`rounded border px-2.5 py-1 text-xs font-medium ${
            pageView
              ? 'border-zinc-900 bg-zinc-900 text-white'
              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
          }`}
        >
          Page View
        </button>

        <button
          type="button"
          onClick={toggleFocusMode}
          title={focusMode ? 'Exit Focus Mode' : 'Focus Mode'}
          className="rounded border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-50"
        >
          {focusMode ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>

        {!focusMode && (
          <button
            type="button"
            onClick={toggleRightSidebar}
            title="Toggle Inspector"
            className={`rounded border p-1.5 ${
              rightSidebarOpen
                ? 'border-zinc-900 bg-zinc-100 text-zinc-900'
                : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <PanelRight className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={toggleManglish}
          title="Switch Typing Language: English / Manglish→Malayalam (Ctrl+M)"
          className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
            manglishEnabled
              ? 'border-zinc-900 bg-zinc-900 text-white'
              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
          }`}
        >
          <span className="font-malayalam">
            {manglishEnabled ? 'മ · ML' : 'EN'}
          </span>
        </button>

        {onToggleDictation && (
          <button
            type="button"
            onClick={onToggleDictation}
            title={
              isDictating
                ? 'Stop Malayalam Voice Dictation'
                : 'Start Live Voice Dictation'
            }
            className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
              isDictating
                ? 'border-red-600 bg-red-600 text-white'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
            }`}
          >
            {isDictating ? (
              <MicOff className="h-3.5 w-3.5" />
            ) : (
              <Mic className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {isDictating ? 'Listening...' : 'Dictate'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onManualSave}
          disabled={saveStatus === 'saving'}
          className="inline-flex items-center gap-1.5 rounded bg-zinc-900 px-3 py-1 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
        >
          {saveStatus === 'saved' ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {saveStatus === 'saving'
            ? 'Saving...'
            : saveStatus === 'saved'
              ? 'Saved'
              : saveStatus === 'offline'
                ? 'Offline'
                : saveStatus === 'conflict'
                  ? 'Sync conflict'
                  : saveStatus === 'error'
                    ? 'Save failed'
                    : 'Save'}
        </button>

        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          title="Keyboard Shortcuts Reference"
          className="rounded border border-zinc-200 p-1.5 text-zinc-700 hover:bg-zinc-50"
        >
          <Keyboard className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          disabled={!onOpenExport}
          title="Export Screenplay PDF"
          className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:text-zinc-400"
        >
          <FileDown className="h-3.5 w-3.5" />
          Export
        </button>
      </div>
    </div>
    <ShortcutReferenceModal
      open={shortcutsOpen}
      onClose={() => setShortcutsOpen(false)}
    />
  </>
  );
}
