import { Editor } from '@tiptap/core';
import {
  DEFAULT_ENTER_TRANSITIONS,
  SCREENPLAY_ELEMENT_TYPES,
  type ScreenplayElementType,
} from '@scriptflow/screenplay-engine';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  createScreenplayExtensions,
  cycleScreenplayElement,
  getActiveScreenplayElement,
  redoScreenplay,
  setScreenplayElement,
  undoScreenplay,
} from '../src/index.js';

function createTestEditor(
  initialContent: Record<string, unknown> = {
    type: 'doc',
    content: [{ type: 'sceneHeading', content: [] }],
  },
) {
  return new Editor({
    extensions: createScreenplayExtensions(),
    content: initialContent,
  });
}

function triggerShortcut(
  editor: Editor,
  key: string,
  modifiers: { ctrlKey?: boolean; altKey?: boolean; shiftKey?: boolean } = {},
) {
  const event = new KeyboardEvent('keydown', {
    key,
    ctrlKey: modifiers.ctrlKey ?? false,
    altKey: modifiers.altKey ?? false,
    shiftKey: modifiers.shiftKey ?? false,
    bubbles: true,
    cancelable: true,
  });
  editor.view.dom.dispatchEvent(event);
}

describe('editor-extensions (Screenplay Editor Behavior)', () => {
  let editor: Editor;

  beforeEach(() => {
    editor = createTestEditor();
  });

  it('supports converting between all 8 screenplay element types via shortcuts and commands', () => {
    editor.commands.setContent({
      type: 'doc',
      content: [
        { type: 'action', content: [{ type: 'text', text: 'അർജുൻ നടക്കുന്നു.' }] },
      ],
    });
    editor.commands.focus(4);

    SCREENPLAY_ELEMENT_TYPES.forEach((elementType, index) => {
      triggerShortcut(editor, String(index + 1), {
        ctrlKey: true,
        altKey: true,
      });
      expect(getActiveScreenplayElement(editor)).toBe(elementType);
      // Preserves Malayalam text without loss
      expect(editor.getJSON().content?.[0]?.content?.[0]?.text).toBe(
        'അർജുൻ നടക്കുന്നു.',
      );
    });
  });

  it('implements all 8 automatic Enter transitions without unwanted empty paragraphs', () => {
    const entries = Object.entries(DEFAULT_ENTER_TRANSITIONS) as Array<
      [ScreenplayElementType, ScreenplayElementType]
    >;

    for (const [current, expectedNext] of entries) {
      editor.commands.setContent({
        type: 'doc',
        content: [
          { type: current, content: [{ type: 'text', text: 'Test line' }] },
        ],
      });
      const endPos = editor.state.doc.content.size - 1;
      editor.commands.focus(endPos);

      triggerShortcut(editor, 'Enter');

      const doc = editor.getJSON();
      expect(doc.content).toHaveLength(2);
      expect(doc.content?.[0]?.type).toBe(current);
      expect(doc.content?.[1]?.type).toBe(expectedNext);
      expect(getActiveScreenplayElement(editor)).toBe(expectedNext);
    }
  });

  it('cycles forward with Tab and backward with Shift+Tab without losing text', () => {
    editor.commands.setContent({
      type: 'doc',
      content: [
        { type: 'sceneHeading', content: [{ type: 'text', text: 'പുറം. കൊച്ചി ബീച്ച്' }] },
      ],
    });
    editor.commands.focus(5);

    triggerShortcut(editor, 'Tab');
    expect(getActiveScreenplayElement(editor)).toBe('action');
    expect(editor.getText()).toBe('പുറം. കൊച്ചി ബീച്ച്');

    triggerShortcut(editor, 'Tab');
    expect(getActiveScreenplayElement(editor)).toBe('character');

    triggerShortcut(editor, 'Tab', { shiftKey: true });
    expect(getActiveScreenplayElement(editor)).toBe('action');

    // Wrap around backward from sceneHeading -> note
    cycleScreenplayElement(editor, -1);
    expect(getActiveScreenplayElement(editor)).toBe('sceneHeading');
    cycleScreenplayElement(editor, -1);
    expect(getActiveScreenplayElement(editor)).toBe('note');
  });

  it('preserves cursor position when converting element types', () => {
    editor.commands.setContent({
      type: 'doc',
      content: [{ type: 'action', content: [{ type: 'text', text: 'Hello world' }] }],
    });
    editor.commands.setTextSelection(6); // after "Hello"
    expect(editor.state.selection.$from.parentOffset).toBe(5);

    setScreenplayElement(editor, 'dialogue');
    expect(getActiveScreenplayElement(editor)).toBe('dialogue');
    expect(editor.state.selection.$from.parentOffset).toBe(5);
  });

  it('restores both content and element formatting on Undo and Redo', () => {
    const localEditor = createTestEditor({
      type: 'doc',
      content: [{ type: 'action', content: [{ type: 'text', text: 'അർജുൻ' }] }],
    });
    localEditor.commands.focus(4);

    setScreenplayElement(localEditor, 'character');
    expect(getActiveScreenplayElement(localEditor)).toBe('character');

    undoScreenplay(localEditor);
    expect(getActiveScreenplayElement(localEditor)).toBe('action');

    redoScreenplay(localEditor);
    expect(getActiveScreenplayElement(localEditor)).toBe('character');
    localEditor.destroy();
  });

  it('supports Malayalam conjuncts, chillus, vowel signs, and mixed English text', () => {
    const mixedText = 'നീ എന്തിനാണ് ഇവിടെ വന്നത്? Wait for me, അർജുൻ.';
    editor.commands.setContent({
      type: 'doc',
      content: [{ type: 'dialogue', content: [{ type: 'text', text: mixedText }] }],
    });
    expect(editor.getText()).toBe(mixedText);
    expect(getActiveScreenplayElement(editor)).toBe('dialogue');
  });

  it('does not interrupt IME composition (view.composing = true)', () => {
    editor.commands.setContent({
      type: 'doc',
      content: [{ type: 'action', content: [{ type: 'text', text: 'മലയാള' }] }],
    });
    editor.commands.focus(5);

    // Simulate active IME composition
    Object.defineProperty(editor.view, 'composing', {
      value: true,
      configurable: true,
    });

    triggerShortcut(editor, 'Enter');
    expect(editor.getJSON().content).toHaveLength(1);

    triggerShortcut(editor, 'Tab');
    expect(getActiveScreenplayElement(editor)).toBe('action');

    triggerShortcut(editor, '3', { ctrlKey: true, altKey: true });
    expect(getActiveScreenplayElement(editor)).toBe('action');
  });

  it('supports pasting Malayalam Unicode text into the active block', () => {
    editor.commands.setContent({
      type: 'doc',
      content: [{ type: 'dialogue', content: [] }],
    });
    editor.commands.focus(1);
    editor.commands.insertContent('കടൽത്തീരത്ത് ഒരു കാർ വന്ന് നിൽക്കുന്നു.');
    expect(editor.getText()).toBe('കടൽത്തീരത്ത് ഒരു കാർ വന്ന് നിൽക്കുന്നു.');
  });

  it('handles empty-block conversions cleanly without losing block structure', () => {
    editor.commands.setContent({
      type: 'doc',
      content: [{ type: 'sceneHeading', content: [] }],
    });
    editor.commands.focus(1);

    setScreenplayElement(editor, 'transition');
    expect(getActiveScreenplayElement(editor)).toBe('transition');
    expect(editor.getJSON().content).toHaveLength(1);
  });
});
