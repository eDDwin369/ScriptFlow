import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { chromium } from 'playwright';

@Injectable()
export class PdfRendererService {
  async renderHtmlToPdf(
    html: string,
    pageSize: 'A4' | 'LETTER' = 'A4',
  ): Promise<Buffer> {
    let browser;
    try {
      browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      const page = await browser.newPage();

      // SSRF defense-in-depth: allow only local document & Google Fonts
      await page.route('**/*', (route) => {
        const url = route.request().url();
        if (
          url === 'about:blank' ||
          url.startsWith('data:') ||
          url.startsWith('https://fonts.googleapis.com/') ||
          url.startsWith('https://fonts.gstatic.com/')
        ) {
          return route.continue();
        }
        return route.abort();
      });

      await page.setContent(html, { waitUntil: 'networkidle' });
      const pdfBuffer = await page.pdf({
        format: pageSize === 'LETTER' ? 'Letter' : 'A4',
        printBackground: true,
        preferCSSPageSize: true,
      });
      return Buffer.from(pdfBuffer);
    } catch (err) {
      throw new ServiceUnavailableException({
        code: 'PDF_RENDER_FAILED',
        message:
          err instanceof Error
            ? `Failed to render PDF with Chromium: ${err.message}`
            : 'Failed to render PDF.',
      });
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }
}
