import type { DocumentDefinition } from '@tinya-code/doc-engine';
import type { DocumentRendererAdapter, DocumentRenderInput } from '@tinya-code/gas-admin-ui';

/**
 * Lazy document renderer adapter: keeps `pdf-lib`, `@pdf-lib/fontkit`, and `qrcode`
 * completely out of the initial Angular bundle until the user clicks an export button.
 * Embeds real static `Inter` TTF fonts from `/fonts/` so glyphs like `·`, `—`, and `…`
 * render cleanly instead of falling back to PDF Standard Helvetica.
 */
export class AppDocumentRendererAdapter implements DocumentRendererAdapter {
  private assetsPromise: Promise<unknown> | null = null;
  private fontsPromise: Promise<unknown> | null = null;

  async exportPdf(input: DocumentRenderInput): Promise<void> {
    const { renderPdf, downloadPdf, createAssetResolver, createFontRegistry } = await import(
      '@tinya-code/doc-engine/pdf'
    );
    if (!this.assetsPromise) {
      this.assetsPromise = Promise.resolve(createAssetResolver({ cloudinaryOptimize: true }));
    }
    if (!this.fontsPromise) {
      const registry = createFontRegistry();
      registry.register('Inter', {
        regular: '/fonts/Inter-Regular.ttf',
        bold: '/fonts/Inter-Bold.ttf',
        italic: '/fonts/Inter-Italic.ttf',
      });
      this.fontsPromise = Promise.resolve(registry);
    }
    const assets = (await this.assetsPromise) as ReturnType<typeof createAssetResolver>;
    const fonts = (await this.fontsPromise) as ReturnType<typeof createFontRegistry>;

    const result = await renderPdf(
      input.template as DocumentDefinition,
      {
        data: input.data,
        locale: input.locale,
        currency: input.currency,
        today: input.today,
      },
      {
        fonts,
        assets,
        metadata: {
          title: input.filename.replace(/\.pdf$/i, ''),
          creator: 'Gestión Terapéutica',
        },
      },
    );
    downloadPdf(result.bytes, input.filename);
  }
}
