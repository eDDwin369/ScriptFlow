import { describe, expect, it } from 'vitest';
import type { ScreenplayDocument } from '@scriptflow/screenplay-engine';
import {
  getFormatTemplate,
  renderScreenplayHtml,
} from '../src/index.js';

describe('formatting-engine', () => {
  it('renders Malayalam screenplay HTML with A4 print CSS, title page, and scene numbers', () => {
    const doc: ScreenplayDocument = {
      type: 'doc',
      content: [
        {
          type: 'sceneHeading',
          content: [{ type: 'text', text: 'പുറം. കൊച്ചി ബീച്ച് - രാത്രി' }],
        },
        {
          type: 'character',
          content: [{ type: 'text', text: 'അർജുൻ' }],
        },
        {
          type: 'dialogue',
          content: [{ type: 'text', text: 'നീ എന്തിനാണ് ഇവിടെ വന്നത്?' }],
        },
      ],
    };

    const template = getFormatTemplate('malayalam-film-v1');
    const html = renderScreenplayHtml(doc, template, {
      title: 'കടൽത്തീരം',
      authorName: 'Arjun',
      includeTitlePage: true,
      includeSceneNumbers: true,
      includePageNumbers: true,
    });

    expect(html).toContain('size: A4;');
    expect(html).toContain('Noto Sans Malayalam');
    expect(html).toContain('കടൽത്തീരം');
    expect(html).toContain('<span class="sf-scene-num">1.</span>');
    expect(html).toContain('break-after: avoid;');
    expect(html).toContain('അർജുൻ');
  });

  it('escapes HTML characters in user-provided screenplay text', () => {
    const doc: ScreenplayDocument = {
      type: 'doc',
      content: [
        {
          type: 'action',
          content: [{ type: 'text', text: '<script>alert("xss")</script>' }],
        },
      ],
    };

    const html = renderScreenplayHtml(doc, getFormatTemplate('malayalam-film-v1'), {
      title: 'Test',
      includeTitlePage: false,
    });

    expect(html).not.toContain('<script>alert("xss")</script>');
    expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
  });

  it('excludes Note elements from PDF export by default', () => {
    const doc: ScreenplayDocument = {
      type: 'doc',
      content: [
        {
          type: 'action',
          content: [{ type: 'text', text: 'Visible action' }],
        },
        {
          type: 'note',
          content: [{ type: 'text', text: 'Private writer note' }],
        },
      ],
    };

    const defaultHtml = renderScreenplayHtml(
      doc,
      getFormatTemplate('malayalam-film-v1'),
      { title: 'Test', includeTitlePage: false },
    );
    expect(defaultHtml).toContain('Visible action');
    expect(defaultHtml).not.toContain('Private writer note');

    const withNotesHtml = renderScreenplayHtml(
      doc,
      getFormatTemplate('malayalam-film-v1'),
      { title: 'Test', includeTitlePage: false, includeNotes: true },
    );
    expect(withNotesHtml).toContain('Private writer note');
  });
});
