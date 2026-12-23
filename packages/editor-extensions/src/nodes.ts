import { mergeAttributes, Node, type Editor } from '@tiptap/core';
import {
  SCREENPLAY_ELEMENT_TYPES,
  type ScreenplayElementType,
} from '@scriptflow/screenplay-engine';

export const ScreenplayDoc = Node.create({
  name: 'doc',
  topNode: true,
  content: 'screenplayBlock+',
});

function createScreenplayNode(
  name: ScreenplayElementType,
  className: string,
  extraAttrs: Record<string, { default: unknown }> = {},
) {
  return Node.create({
    name,
    group: 'screenplayBlock',
    content: 'inline*',
    defining: true,

    addAttributes() {
      return {
        id: { default: null },
        ...extraAttrs,
      };
    },

    parseHTML() {
      return [{ tag: `div[data-element-type="${name}"]` }];
    },

    renderHTML({ HTMLAttributes }) {
      return [
        'div',
        mergeAttributes(HTMLAttributes, {
          'data-element-type': name,
          class: `sf-node ${className}`,
        }),
        0,
      ];
    },
  });
}

export const SceneHeadingNode = createScreenplayNode(
  'sceneHeading',
  'sf-scene-heading',
  { sceneNumber: { default: null } },
);
export const ActionNode = createScreenplayNode('action', 'sf-action');
export const CharacterNode = createScreenplayNode('character', 'sf-character');
export const DialogueNode = createScreenplayNode('dialogue', 'sf-dialogue');
export const ParentheticalNode = createScreenplayNode(
  'parenthetical',
  'sf-parenthetical',
);
export const TransitionNode = createScreenplayNode('transition', 'sf-transition');
export const ShotNode = createScreenplayNode('shot', 'sf-shot');
export const NoteNode = createScreenplayNode('note', 'sf-note');

export function getActiveScreenplayElement(
  editor: Editor | null,
): ScreenplayElementType {
  if (!editor) return 'action';
  const parentName = editor.state.selection.$from.parent.type.name;
  return (
    SCREENPLAY_ELEMENT_TYPES.includes(parentName as ScreenplayElementType)
      ? parentName
      : 'action'
  ) as ScreenplayElementType;
}

/**
 * Converts the active block to `elementType` using a ProseMirror transaction,
 * preserving text and cursor position. No-ops during active IME composition.
 */
export function setScreenplayElement(
  editor: Editor,
  elementType: ScreenplayElementType,
): boolean {
  if (editor.view.composing) {
    return false;
  }

  const targetType = editor.schema.nodes[elementType];
  if (!targetType) {
    return false;
  }

  const { $from } = editor.state.selection;
  if ($from.parent.type.name === elementType) {
    return true;
  }

  const blockStart = $from.before($from.depth);
  const relativeOffset = $from.parentOffset;

  return editor
    .chain()
    .focus()
    .setNode(elementType)
    .command(({ tr, dispatch }) => {
      if (dispatch) {
        const mappedPos = Math.min(
          blockStart + 1 + relativeOffset,
          tr.doc.content.size,
        );
        const TextSelection = editor.state.selection.constructor as new (
          $pos: ReturnType<typeof tr.doc.resolve>,
        ) => typeof editor.state.selection;
        tr.setSelection(new TextSelection(tr.doc.resolve(mappedPos)));
      }
      return true;
    })
    .run();
}

/**
 * Cycles forward (+1) or backward (-1) through the 8 screenplay element types
 * without losing text or interrupting IME composition.
 */
export function cycleScreenplayElement(
  editor: Editor,
  direction: 1 | -1 = 1,
): boolean {
  if (editor.view.composing) {
    return false;
  }

  const current = getActiveScreenplayElement(editor);
  const currentIndex = SCREENPLAY_ELEMENT_TYPES.indexOf(current);
  const count = SCREENPLAY_ELEMENT_TYPES.length;
  const nextIndex = (currentIndex + direction + count) % count;
  const nextType = SCREENPLAY_ELEMENT_TYPES[nextIndex]!;

  return setScreenplayElement(editor, nextType);
}

export function undoScreenplay(editor: Editor): boolean {
  return editor.chain().focus().undo().run();
}

export function redoScreenplay(editor: Editor): boolean {
  return editor.chain().focus().redo().run();
}

export function canUndoScreenplay(editor: Editor | null): boolean {
  return Boolean(editor?.can().undo());
}

export function canRedoScreenplay(editor: Editor | null): boolean {
  return Boolean(editor?.can().redo());
}
