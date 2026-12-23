import type { ScreenplayElementType } from '@scriptflow/screenplay-engine';
import { create } from 'zustand';

export type SaveStatus =
  | 'saved'
  | 'saving'
  | 'dirty'
  | 'offline'
  | 'error'
  | 'conflict';

interface EditorStoreState {
  activeElement: ScreenplayElementType;
  zoom: number;
  pageView: boolean;
  focusMode: boolean;
  rightSidebarOpen: boolean;
  saveStatus: SaveStatus;
  revision: number;
  manglishEnabled: boolean;
  setActiveElement: (element: ScreenplayElementType) => void;
  setZoom: (zoom: number) => void;
  togglePageView: () => void;
  toggleFocusMode: () => void;
  toggleRightSidebar: () => void;
  toggleManglish: () => void;
  setSaveStatus: (status: SaveStatus) => void;
  setRevision: (revision: number) => void;
}

export const useEditorStore = create<EditorStoreState>((set) => ({
  activeElement: 'action',
  zoom: 1,
  pageView: true,
  focusMode: false,
  rightSidebarOpen: true,
  saveStatus: 'saved',
  revision: 1,
  manglishEnabled: false,
  setActiveElement: (activeElement) => set({ activeElement }),
  setZoom: (zoom) => set({ zoom: Math.min(1.5, Math.max(0.75, zoom)) }),
  togglePageView: () => set((s) => ({ pageView: !s.pageView })),
  toggleFocusMode: () => set((s) => ({ focusMode: !s.focusMode })),
  toggleRightSidebar: () =>
    set((s) => ({ rightSidebarOpen: !s.rightSidebarOpen })),
  toggleManglish: () => set((s) => ({ manglishEnabled: !s.manglishEnabled })),
  setSaveStatus: (saveStatus) => set({ saveStatus }),
  setRevision: (revision) => set({ revision }),
}));
