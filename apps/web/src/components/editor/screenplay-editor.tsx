'use client';

import {
  createScreenplayExtensions,
  getActiveScreenplayElement,
} from '@scriptflow/editor-extensions';
import {
  getManglishSuggestions,
  getScreenplayMetadata,
  parseScreenplay,
  type ScreenplayDocument,
  type ScreenplayMetadata,
} from '@scriptflow/screenplay-engine';
import type {
  SaveScriptContentResponse,
  ScriptDetail,
} from '@scriptflow/shared-types';
import { EditorContent, useEditor } from '@tiptap/react';
import {
  ArrowLeft,
  Film,
  History,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest, ApiClientError } from '@/lib/api';
import {
  getLocalDraft,
  markDraftSynced,
  saveLocalDraft,
  type LocalScriptDraft,
} from '@/lib/autosave-db';
import { useVoiceDictation } from '@/hooks/use-voice-dictation';
import { useEditorStore } from '@/stores/editor-store';
import { CharacterManagerModal } from './character-manager-modal';
import { EditorToolbar } from './editor-toolbar';
import { ManglishSuggestions } from './manglish-suggestions';
import { VersionHistoryModal } from './version-history-modal';

interface ScreenplayEditorProps {
  script: ScriptDetail;
  onOpenExport?: () => void;
}

const EMPTY_METADATA: ScreenplayMetadata = {
  scenes: [],
  characters: [],
  statistics: {
    wordCount: 0,
    graphemeCount: 0,
    sceneCount: 0,
    characterCount: 0,
    dialogueCount: 0,
    actionCount: 0,
    estimatedPages: 0,
    estimatedRuntimeMinutes: 0,
  },
};

export function ScreenplayEditor({
  script,
  onOpenExport,
}: ScreenplayEditorProps) {
  const {
    zoom,
    pageView,
    focusMode,
    rightSidebarOpen,
    revision,
    saveStatus,
    manglishEnabled,
    setActiveElement,
    setSaveStatus,
    setRevision,
    toggleManglish,
  } = useEditorStore();

  const [sceneSearch, setSceneSearch] = useState('');
  const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [charactersOpen, setCharactersOpen] = useState(false);
  const [recoverableDraft, setRecoverableDraft] =
    useState<LocalScriptDraft | null>(null);
  const [metadata, setMetadata] = useState<ScreenplayMetadata>(() => {
    try {
      return getScreenplayMetadata(parseScreenplay(script.content));
    } catch {
      return EMPTY_METADATA;
    }
  });

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryAttemptRef = useRef(0);
  const revisionRef = useRef(script.revision);
  const pendingContentRef = useRef<Record<string, unknown> | null>(null);
  const pageContainerRef = useRef<HTMLDivElement | null>(null);
  const [visualPageCount, setVisualPageCount] = useState(1);

  const A4_PAGE_HEIGHT_PX = 1040;

  useEffect(() => {
    if (!pageView || !pageContainerRef.current) {
      setVisualPageCount(1);
      return;
    }

    const el = pageContainerRef.current;
    const updatePages = () => {
      const height = el.scrollHeight;
      setVisualPageCount(Math.max(1, Math.ceil(height / A4_PAGE_HEIGHT_PX)));
    };

    updatePages();
    const observer = new ResizeObserver(updatePages);
    observer.observe(el);
    return () => observer.disconnect();
  }, [pageView]);

  useEffect(() => {
    revisionRef.current = script.revision;
    setRevision(script.revision);
  }, [script.revision, setRevision]);

  // Check IndexedDB for unsynced local changes on mount
  useEffect(() => {
    void getLocalDraft(script.id).then((draft) => {
      if (draft && draft.dirty) {
        setRecoverableDraft(draft);
      }
    });
  }, [script.id]);

  const extensions = useMemo(() => createScreenplayExtensions(), []);

  const persistContent = useCallback(
    async (docJson: Record<string, unknown>) => {
      pendingContentRef.current = docJson;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSaveStatus('offline');
        return;
      }

      setSaveStatus('saving');
      try {
        const res = await apiRequest<SaveScriptContentResponse>(
          `/scripts/${script.id}/content`,
          {
            method: 'PUT',
            body: JSON.stringify({
              expectedRevision: revisionRef.current,
              content: docJson,
            }),
          },
        );
        revisionRef.current = res.revision;
        pendingContentRef.current = null;
        retryAttemptRef.current = 0;
        setRevision(res.revision);
        setSaveStatus('saved');
        await markDraftSynced(script.id, res.revision, docJson);
      } catch (err) {
        if (err instanceof ApiClientError && err.statusCode === 409) {
          setSaveStatus('conflict');
          return;
        }

        setSaveStatus(
          typeof navigator !== 'undefined' && !navigator.onLine
            ? 'offline'
            : 'error',
        );

        // Exponential backoff retry (max 16s)
        const delayMs = Math.min(16_000, 1000 * 2 ** retryAttemptRef.current);
        retryAttemptRef.current += 1;
        if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
        retryTimerRef.current = setTimeout(() => {
          if (pendingContentRef.current) {
            void persistContent(pendingContentRef.current);
          }
        }, delayMs);
      }
    },
    [script.id, setRevision, setSaveStatus],
  );

  // Flush pending offline edits when connectivity returns
  useEffect(() => {
    const handleOnline = () => {
      if (pendingContentRef.current) {
        retryAttemptRef.current = 0;
        void persistContent(pendingContentRef.current);
      }
    };
    const handleOffline = () => {
      if (pendingContentRef.current) {
        setSaveStatus('offline');
      }
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [persistContent, setSaveStatus]);

  // Periodic 10-minute version snapshot while actively editing
  useEffect(() => {
    const interval = setInterval(() => {
      if (saveStatus === 'saved') {
        void apiRequest(`/scripts/${script.id}/versions`, {
          method: 'POST',
          body: JSON.stringify({ description: 'Periodic autosave snapshot' }),
        }).catch(() => {});
      }
    }, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [saveStatus, script.id]);

  // Manglish live transliteration & suggestion state
  const [manglishWord, setManglishWord] = useState('');
  const [manglishSuggestions, setManglishSuggestions] = useState<string[]>([]);
  const [manglishIndex, setManglishIndex] = useState(0);
  const [manglishPos, setManglishPos] = useState<{
    top: number;
    left: number;
  } | null>(null);

  const manglishRef = useRef({
    enabled: manglishEnabled,
    word: '',
    from: 0,
    to: 0,
    suggestions: [] as string[],
    selectedIndex: 0,
  });

  useEffect(() => {
    manglishRef.current.enabled = manglishEnabled;
    if (!manglishEnabled) {
      manglishRef.current.word = '';
      manglishRef.current.suggestions = [];
      setManglishWord('');
      setManglishSuggestions([]);
      setManglishPos(null);
    }
  }, [manglishEnabled]);

  // Ctrl+M / Cmd+M or F9 toggles EN <-> മ (Manglish) anywhere in the editor
  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (
        ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'm') ||
        e.key === 'F9'
      ) {
        e.preventDefault();
        toggleManglish();
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [toggleManglish]);

  const editorRef = useRef<ReturnType<typeof useEditor>>(null);

  const clearManglishPopup = useCallback(() => {
    manglishRef.current.word = '';
    manglishRef.current.suggestions = [];
    manglishRef.current.selectedIndex = 0;
    setManglishWord('');
    setManglishSuggestions([]);
    setManglishIndex(0);
    setManglishPos(null);
  }, []);

  const commitManglishSuggestion = useCallback(
    (replacement: string, appendSpace = false) => {
      const ed = editorRef.current;
      if (!ed) return;
      const { from, to } = manglishRef.current;
      const textToInsert = appendSpace ? `${replacement} ` : replacement;
      ed.chain()
        .focus()
        .insertContentAt({ from, to }, textToInsert)
        .run();
      clearManglishPopup();
    },
    [clearManglishPopup],
  );

  const refreshManglishSuggestions = useCallback(
    (ed: NonNullable<ReturnType<typeof useEditor>>) => {
      if (!manglishRef.current.enabled || ed.view.composing) {
        clearManglishPopup();
        return;
      }

      const { selection } = ed.state;
      if (!selection.empty) {
        clearManglishPopup();
        return;
      }

      const { $from } = selection;
      const textBefore = $from.parent.textBetween(
        0,
        $from.parentOffset,
        undefined,
        '\ufffc',
      );
      const match = /([a-zA-Z]+)$/.exec(textBefore);

      if (!match) {
        clearManglishPopup();
        return;
      }

      const word = match[1]!;
      const malSuggestions = getManglishSuggestions(word, 4);
      const suggestions = malSuggestions.includes(word)
        ? malSuggestions
        : [...malSuggestions, word];
      if (suggestions.length === 0) {
        clearManglishPopup();
        return;
      }

      const to = $from.pos;
      const from = to - word.length;
      const coords = ed.view.coordsAtPos(to);

      manglishRef.current.word = word;
      manglishRef.current.from = from;
      manglishRef.current.to = to;
      manglishRef.current.suggestions = suggestions;
      manglishRef.current.selectedIndex = 0;

      setManglishWord(word);
      setManglishSuggestions(suggestions);
      setManglishIndex(0);
      setManglishPos({
        top: Math.min(coords.bottom + 6, window.innerHeight - 220),
        left: Math.min(coords.left, window.innerWidth - 240),
      });
    },
    [clearManglishPopup],
  );

  const editor = useEditor({
    extensions,
    content: script.content,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'sf-editor min-h-[75vh]',
        spellcheck: 'true',
      },
      handleKeyDown: (_view, event) => {
        const state = manglishRef.current;
        if (!state.enabled || state.suggestions.length === 0) {
          return false;
        }

        if (event.key === 'ArrowDown') {
          event.preventDefault();
          const next = (state.selectedIndex + 1) % state.suggestions.length;
          state.selectedIndex = next;
          setManglishIndex(next);
          return true;
        }

        if (event.key === 'ArrowUp') {
          event.preventDefault();
          const prev =
            (state.selectedIndex - 1 + state.suggestions.length) %
            state.suggestions.length;
          state.selectedIndex = prev;
          setManglishIndex(prev);
          return true;
        }

        if (event.key === 'Enter' || event.key === 'Tab') {
          event.preventDefault();
          const chosen = state.suggestions[state.selectedIndex];
          if (chosen) {
            commitManglishSuggestion(chosen, false);
          }
          return true;
        }

        if (event.key === ' ') {
          event.preventDefault();
          const chosen = state.suggestions[state.selectedIndex];
          if (chosen) {
            commitManglishSuggestion(chosen, true);
          }
          return true;
        }

        if (event.key === 'Escape') {
          event.preventDefault();
          clearManglishPopup();
          return true;
        }

        const num = Number(event.key);
        if (
          !event.ctrlKey &&
          !event.altKey &&
          !event.metaKey &&
          num >= 1 &&
          num <= state.suggestions.length
        ) {
          event.preventDefault();
          const chosen = state.suggestions[num - 1];
          if (chosen) {
            commitManglishSuggestion(chosen, true);
          }
          return true;
        }

        return false;
      },
    },
    onSelectionUpdate: ({ editor: ed }) => {
      setActiveElement(getActiveScreenplayElement(ed));
      refreshManglishSuggestions(ed);
    },
    onUpdate: ({ editor: ed }) => {
      setActiveElement(getActiveScreenplayElement(ed));
      setSaveStatus('dirty');
      refreshManglishSuggestions(ed);

      const json = ed.getJSON() as ScreenplayDocument;
      const jsonRecord = json as unknown as Record<string, unknown>;

      try {
        setMetadata(getScreenplayMetadata(parseScreenplay(json)));
      } catch {
        // Ignore transient intermediate parse errors
      }

      void saveLocalDraft({
        scriptId: script.id,
        content: jsonRecord,
        baseRevision: revisionRef.current,
        dirty: true,
        updatedAt: Date.now(),
      });

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(() => {
        void persistContent(jsonRecord);
      }, 1500);
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const handleManualSave = useCallback(() => {
    if (!editor) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    void persistContent(editor.getJSON() as Record<string, unknown>);
  }, [editor, persistContent]);

  const handleVoiceTranscript = useCallback(
    (text: string) => {
      if (!editor || editor.view.composing) return;
      editor.chain().focus().insertContent(`${text} `).run();
    },
    [editor],
  );

  const dictation = useVoiceDictation({
    defaultLocale: script.language === 'en' ? 'en-IN' : 'ml-IN',
    onFinalTranscript: handleVoiceTranscript,
  });

  const handleRestoreDraft = useCallback(() => {
    if (!editor || !recoverableDraft) return;
    editor.commands.setContent(recoverableDraft.content);
    setRecoverableDraft(null);
    void persistContent(recoverableDraft.content);
  }, [editor, persistContent, recoverableDraft]);

  const handleDiscardDraft = useCallback(async () => {
    setRecoverableDraft(null);
    await markDraftSynced(script.id, revisionRef.current, script.content);
  }, [script.content, script.id]);

  const handleReloadServer = useCallback(async () => {
    if (!editor) return;
    const latest = await apiRequest<ScriptDetail>(`/scripts/${script.id}`);
    revisionRef.current = latest.revision;
    setRevision(latest.revision);
    editor.commands.setContent(latest.content);
    await markDraftSynced(script.id, latest.revision, latest.content);
    setSaveStatus('saved');
  }, [editor, script.id, setRevision, setSaveStatus]);

  const handleForceOverwrite = useCallback(async () => {
    if (!editor) return;
    const latest = await apiRequest<ScriptDetail>(`/scripts/${script.id}`);
    revisionRef.current = latest.revision;
    setRevision(latest.revision);
    await persistContent(editor.getJSON() as Record<string, unknown>);
  }, [editor, persistContent, script.id, setRevision]);

  const handleAddScene = useCallback(() => {
    if (!editor) return;
    const endPos = editor.state.doc.content.size;
    const prefix = script.language === 'en' ? 'EXT. ' : '';
    editor
      .chain()
      .focus(endPos)
      .insertContent({
        type: 'sceneHeading',
        content: prefix ? [{ type: 'text', text: prefix }] : [],
      })
      .run();
  }, [editor, script.language]);

  const jumpToScene = useCallback(
    (nodeIndex: number, sceneIdx: number) => {
      setSelectedSceneIndex(sceneIdx);
      if (!editor) return;

      let pos = 0;
      const { doc } = editor.state;
      for (let i = 0; i < Math.min(nodeIndex, doc.childCount); i += 1) {
        pos += doc.child(i).nodeSize;
      }
      editor.chain().focus(pos + 1).scrollIntoView().run();
    },
    [editor],
  );

  const filteredScenes = useMemo(() => {
    const q = sceneSearch.trim().toLowerCase();
    if (!q) return metadata.scenes;
    return metadata.scenes.filter((s) =>
      s.heading.toLowerCase().includes(q),
    );
  }, [metadata.scenes, sceneSearch]);

  const activeScene =
    metadata.scenes[selectedSceneIndex] ?? metadata.scenes[0] ?? null;

  return (
    <div className="flex h-screen flex-col bg-paper text-ink">
      {/* Top Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-4">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Dashboard
          </Link>
          <span className="text-zinc-300">/</span>
          <h1 className="font-malayalam text-sm font-semibold text-zinc-900">
            {script.title}
          </h1>
          <span className="hidden rounded bg-zinc-100 px-2 py-0.5 text-[11px] font-medium uppercase text-zinc-600 sm:inline-block">
            {script.language}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <button
            type="button"
            onClick={() => setCharactersOpen(true)}
            className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Users className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Characters</span>
          </button>
          <button
            type="button"
            onClick={() => setVersionsOpen(true)}
            className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">History</span>
          </button>
          <span className="px-1">Rev {revision}</span>
        </div>
      </header>

      {/* Recovery / Conflict Banners */}
      {recoverableDraft && (
        <div className="flex items-center justify-between border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          <span>
            Unsynced local changes from{' '}
            {new Date(recoverableDraft.updatedAt).toLocaleTimeString()} were
            found in IndexedDB.
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleRestoreDraft}
              className="rounded bg-zinc-900 px-2.5 py-1 font-medium text-white"
            >
              Restore Local Changes
            </button>
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="rounded border border-amber-300 bg-white px-2.5 py-1 font-medium text-amber-900"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {saveStatus === 'conflict' && (
        <div className="flex items-center justify-between border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-900">
          <span>
            Sync conflict: this screenplay was updated in another tab or device.
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReloadServer}
              className="rounded bg-zinc-900 px-2.5 py-1 font-medium text-white"
            >
              Reload Server Version
            </button>
            <button
              type="button"
              onClick={handleForceOverwrite}
              className="rounded border border-red-300 bg-white px-2.5 py-1 font-medium text-red-900"
            >
              Keep &amp; Save My Draft
            </button>
          </div>
        </div>
      )}

      {/* Formatting Toolbar */}
      <EditorToolbar
        editor={editor}
        onManualSave={handleManualSave}
        onOpenExport={onOpenExport}
        isDictating={dictation.isListening}
        onToggleDictation={dictation.toggle}
      />

      {/* Live Voice Dictation Status Bar */}
      {(dictation.isListening || dictation.error) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-900 px-4 py-2 text-xs text-white">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            {dictation.isListening && (
              <span className="inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-red-400" />
            )}
            <span className="font-malayalam truncate text-zinc-100">
              {dictation.error
                ? dictation.error
                : dictation.interimText
                  ? dictation.interimText
                  : 'Speak in Malayalam or English — words will appear at your cursor...'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                dictation.switchLocale(
                  dictation.locale === 'ml-IN' ? 'en-IN' : 'ml-IN',
                )
              }
              className="rounded border border-zinc-700 px-2 py-0.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800"
            >
              {dictation.locale === 'ml-IN' ? 'മലയാളം (ml-IN)' : 'English (en-IN)'}
            </button>
            {dictation.isListening && (
              <button
                type="button"
                onClick={dictation.stop}
                className="rounded bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-900 hover:bg-zinc-200"
              >
                Stop
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3-Pane Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {!focusMode && (
          <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-200 bg-white md:flex">
            <div className="border-b border-zinc-200 p-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  <Film className="h-3.5 w-3.5" />
                  Scenes ({metadata.scenes.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddScene}
                  className="inline-flex items-center gap-1 rounded bg-zinc-900 px-2 py-1 text-[11px] font-medium text-white hover:bg-zinc-800"
                >
                  <Plus className="h-3 w-3" />
                  Scene
                </button>
              </div>
              <div className="relative mt-2.5">
                <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={sceneSearch}
                  onChange={(e) => setSceneSearch(e.target.value)}
                  placeholder="Search scenes..."
                  className="w-full rounded border border-zinc-200 bg-paper py-1.5 pl-8 pr-2 text-xs focus:border-zinc-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {filteredScenes.length === 0 ? (
                <p className="p-3 text-xs text-zinc-400">
                  No scenes yet. Start with a Scene Heading.
                </p>
              ) : (
                <ul className="space-y-1">
                  {filteredScenes.map((scene, idx) => (
                    <li key={scene.id}>
                      <button
                        type="button"
                        onClick={() => jumpToScene(scene.nodeIndex, idx)}
                        className={`w-full rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                          selectedSceneIndex === idx
                            ? 'bg-zinc-900 text-white'
                            : 'text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        <span className="mr-1.5 font-semibold opacity-60">
                          {scene.sceneNumber}.
                        </span>
                        <span className="font-malayalam">{scene.heading}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="max-h-52 overflow-y-auto border-t border-zinc-200 p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                <Users className="h-3.5 w-3.5" />
                Characters ({metadata.characters.length})
              </div>
              {metadata.characters.length === 0 ? (
                <p className="mt-2 text-xs text-zinc-400">
                  Characters appear automatically as you write Character cues.
                </p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {metadata.characters.map((char) => (
                    <li
                      key={char.name}
                      className="flex items-center justify-between text-xs text-zinc-700"
                    >
                      <span className="font-malayalam truncate">{char.name}</span>
                      <span className="text-[11px] text-zinc-400">
                        {char.dialogueCount}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        )}

        <main className="flex-1 overflow-y-auto bg-paper px-4 py-8 sm:px-8">
          <div
            ref={pageContainerRef}
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'top center',
            }}
            className={`relative mx-auto transition-all ${
              pageView
                ? 'min-h-[1040px] max-w-[794px] rounded-sm border border-zinc-200/90 bg-white px-8 py-12 shadow-sm sm:px-16 sm:py-16'
                : 'max-w-3xl px-2 py-4'
            }`}
          >
            {pageView && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                <span className="absolute right-6 top-4 text-[11px] font-medium text-zinc-400">
                  Page 1
                </span>
                {Array.from({ length: Math.max(0, visualPageCount - 1) }).map(
                  (_, idx) => (
                    <div
                      key={idx}
                      style={{ top: `${(idx + 1) * A4_PAGE_HEIGHT_PX}px` }}
                      className="absolute left-0 right-0 flex items-center justify-between border-y border-zinc-200 bg-paper/95 px-6 py-1.5"
                    >
                      <span className="text-[10px] uppercase tracking-wider text-zinc-400">
                        Page Break
                      </span>
                      <span className="text-[11px] font-medium text-zinc-500">
                        Page {idx + 2}
                      </span>
                    </div>
                  ),
                )}
              </div>
            )}
            <EditorContent editor={editor} />
          </div>
        </main>

        {!focusMode && rightSidebarOpen && (
          <aside className="hidden w-64 shrink-0 flex-col border-l border-zinc-200 bg-white p-4 lg:flex">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Current Scene
            </h2>
            {activeScene ? (
              <div className="mt-3 space-y-2 rounded-lg border border-zinc-200 bg-paper p-3 text-xs">
                <p className="font-malayalam font-semibold text-zinc-900">
                  {activeScene.sceneNumber}. {activeScene.heading}
                </p>
                {activeScene.location && (
                  <p className="text-zinc-600">
                    <span className="font-medium">Location:</span>{' '}
                    {activeScene.location}
                  </p>
                )}
                {activeScene.timeOfDay && (
                  <p className="text-zinc-600">
                    <span className="font-medium">Time:</span>{' '}
                    {activeScene.timeOfDay}
                  </p>
                )}
                <p className="text-zinc-600">
                  <span className="font-medium">Characters:</span>{' '}
                  {activeScene.characters.length > 0
                    ? activeScene.characters.join(', ')
                    : 'None yet'}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-zinc-400">
                Add a Scene Heading to see scene details.
              </p>
            )}

            <h2 className="mt-6 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Document Statistics
            </h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-zinc-500">Words</dt>
                <dd className="font-medium text-zinc-900">
                  {metadata.statistics.wordCount}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Graphemes</dt>
                <dd className="font-medium text-zinc-900">
                  {metadata.statistics.graphemeCount}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Scenes</dt>
                <dd className="font-medium text-zinc-900">
                  {metadata.statistics.sceneCount}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Characters</dt>
                <dd className="font-medium text-zinc-900">
                  {metadata.statistics.characterCount}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-zinc-500">Est. Pages</dt>
                <dd className="font-medium text-zinc-900">
                  {metadata.statistics.estimatedPages}
                </dd>
              </div>
            </dl>
          </aside>
        )}
      </div>

      <VersionHistoryModal
        open={versionsOpen}
        scriptId={script.id}
        onClose={() => setVersionsOpen(false)}
        onRestored={(restored) => {
          revisionRef.current = restored.revision;
          setRevision(restored.revision);
          editor?.commands.setContent(restored.content);
          setSaveStatus('saved');
        }}
      />

      <CharacterManagerModal
        open={charactersOpen}
        projectId={script.projectId}
        onClose={() => setCharactersOpen(false)}
      />

      <ManglishSuggestions
        word={manglishWord}
        suggestions={manglishSuggestions}
        selectedIndex={manglishIndex}
        position={manglishPos}
        onSelect={(choice) => commitManglishSuggestion(choice, true)}
      />
    </div>
  );
}
