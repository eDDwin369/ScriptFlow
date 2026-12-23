import {
  getNodeText,
  type ScreenplayDocument,
  type ScreenplayElementType,
} from '@scriptflow/screenplay-engine';
import type { FormatConfig, RenderExportOptions } from './templates.js';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildElementCss(
  type: ScreenplayElementType,
  config: FormatConfig,
): string {
  const rule = config.elements[type];
  return `
    .sf-${type} {
      margin-top: ${rule.spaceBeforePt}pt;
      margin-bottom: ${rule.spaceAfterPt}pt;
      margin-left: ${rule.marginLeftMm}mm;
      margin-right: ${rule.marginRightMm}mm;
      text-align: ${rule.textAlign};
      font-weight: ${rule.bold ? '700' : '400'};
      font-style: ${rule.italic ? 'italic' : 'normal'};
      text-transform: ${rule.uppercase ? 'uppercase' : 'none'};
      ${rule.keepWithNext ? 'break-after: avoid; page-break-after: avoid;' : ''}
      break-inside: avoid;
      page-break-inside: avoid;
    }
  `;
}

export function renderScreenplayHtml(
  document: ScreenplayDocument,
  baseConfig: FormatConfig,
  options: RenderExportOptions,
): string {
  const pageSize = options.pageSize ?? baseConfig.pageSize;
  const fontFamily = options.fontFamily ?? baseConfig.fontFamily;
  const fontSizePt = options.fontSizePt ?? baseConfig.fontSizePt;
  const includeTitlePage = options.includeTitlePage ?? true;
  const includePageNumbers = options.includePageNumbers ?? true;
  const includeSceneNumbers = options.includeSceneNumbers ?? true;
  const includeNotes = options.includeNotes ?? false;

  const elementCss = (
    Object.keys(baseConfig.elements) as ScreenplayElementType[]
  )
    .map((type) => buildElementCss(type, baseConfig))
    .join('\n');

  let sceneCounter = 0;
  const bodyHtml = document.content
    .filter((node) => includeNotes || node.type !== 'note')
    .map((node) => {
      const rawText = getNodeText(node);
      const safeText = escapeHtml(rawText);

      if (node.type === 'sceneHeading') {
        sceneCounter += 1;
        const prefix = includeSceneNumbers
          ? `<span class="sf-scene-num">${sceneCounter}.</span> `
          : '';
        return `<div class="sf-node sf-sceneHeading">${prefix}${safeText || '&nbsp;'}</div>`;
      }

      if (node.type === 'note') {
        return `<div class="sf-node sf-note">[Note: ${safeText}]</div>`;
      }

      return `<div class="sf-node sf-${node.type}">${safeText || '&nbsp;'}</div>`;
    })
    .join('\n');

  const titlePageHtml = includeTitlePage
    ? `
      <section class="sf-title-page">
        <div class="sf-title-center">
          <h1>${escapeHtml(options.title)}</h1>
          ${
            options.authorName
              ? `<p class="sf-author">Written by<br /><strong>${escapeHtml(options.authorName)}</strong></p>`
              : ''
          }
        </div>
      </section>
    `
    : '';

  return `<!DOCTYPE html>
<html lang="ml">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(options.title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Manjari:wght@400;700&family=Noto+Sans+Malayalam:wght@400;600;700&family=Noto+Serif+Malayalam:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: ${pageSize};
      margin: ${baseConfig.marginsMm.top}mm ${baseConfig.marginsMm.right}mm ${baseConfig.marginsMm.bottom}mm ${baseConfig.marginsMm.left}mm;
      ${
        includePageNumbers
          ? `@top-right { content: counter(page) "."; font-family: '${fontFamily}', sans-serif; font-size: 10pt; color: #52525b; }`
          : ''
      }
    }

    @page :first {
      @top-right { content: normal; }
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      font-family: '${fontFamily}', 'Noto Sans Malayalam', sans-serif;
      font-size: ${fontSizePt}pt;
      line-height: ${baseConfig.lineHeight};
      color: #18181b;
    }

    .sf-title-page {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 90vh;
      text-align: center;
      break-after: page;
      page-break-after: always;
    }

    .sf-title-center h1 {
      font-size: 24pt;
      font-weight: 700;
      margin: 0 0 24pt 0;
    }

    .sf-author {
      font-size: 12pt;
      line-height: 1.6;
      color: #3f3f46;
    }

    .sf-scene-num {
      display: inline-block;
      min-width: 22pt;
      color: #52525b;
    }

    .sf-note {
      border-left: 2pt solid #d4d4d8;
      padding-left: 8pt;
      color: #52525b;
    }

    ${elementCss}
  </style>
</head>
<body>
  ${titlePageHtml}
  <main class="sf-script-body">
    ${bodyHtml}
  </main>
</body>
</html>`;
}
