import { Extension } from '@tiptap/core';
import {
  DEFAULT_ENTER_TRANSITIONS,
  SCREENPLAY_ELEMENT_TYPES,
  type ScreenplayElementType,
} from '@scriptflow/screenplay-engine';
import { cycleScreenplayElement, setScreenplayElement } from './nodes.js';

export interface ScreenplayKeymapOptions {
  enterTransitions?: Record<ScreenplayElementType, ScreenplayElementType>;
}

export const ScreenplayKeymap = Extension.create<ScreenplayKeymapOptions>({
  name: 'screenplayKeymap',

  addOptions() {
    return {
      enterTransitions: DEFAULT_ENTER_TRANSITIONS,
    };
  },

  addKeyboardShortcuts() {
    const transitions =
      this.options.enterTransitions ?? DEFAULT_ENTER_TRANSITIONS;

    const shortcuts: Record<string, () => boolean> = {
      Enter: () => {
        const { editor } = this;
        // Critical IME safety: never intercept Enter while composing Malayalam/Indic input
        if (editor.view.composing) {
          return false;
        }

        const { state } = editor;
        const { $from } = state.selection;
        const currentType = $from.parent.type.name as ScreenplayElementType;
        const nextType = transitions[currentType] ?? 'action';
        const nextNodeType = editor.schema.nodes[nextType];

        if (!nextNodeType) {
          return false;
        }

        // Single atomic ProseMirror transaction: splits block and sets next element type
        return editor.commands.command(({ tr, dispatch }) => {
          if (!state.selection.empty) {
            tr.deleteSelection();
          }
          const pos = tr.selection.$from.pos;
          tr.split(pos, 1, [{ type: nextNodeType }]);
          if (dispatch) {
            dispatch(tr.scrollIntoView());
          }
          return true;
        });
      },

      Tab: () => cycleScreenplayElement(this.editor, 1),

      'Shift-Tab': () => cycleScreenplayElement(this.editor, -1),
    };

    SCREENPLAY_ELEMENT_TYPES.forEach((elementType, index) => {
      shortcuts[`Mod-Alt-${index + 1}`] = () =>
        setScreenplayElement(this.editor, elementType);
    });

    return shortcuts;
  },
});
