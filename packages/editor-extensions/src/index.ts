import History from '@tiptap/extension-history';
import Text from '@tiptap/extension-text';
import { ScreenplayKeymap } from './keymap.js';
import {
  ActionNode,
  CharacterNode,
  DialogueNode,
  NoteNode,
  ParentheticalNode,
  SceneHeadingNode,
  ScreenplayDoc,
  ShotNode,
  TransitionNode,
} from './nodes.js';

export { History };
export * from './nodes.js';
export * from './keymap.js';

export function createScreenplayExtensions() {
  return [
    ScreenplayDoc,
    Text,
    History,
    SceneHeadingNode,
    ActionNode,
    CharacterNode,
    DialogueNode,
    ParentheticalNode,
    TransitionNode,
    ShotNode,
    NoteNode,
    ScreenplayKeymap,
  ];
}
