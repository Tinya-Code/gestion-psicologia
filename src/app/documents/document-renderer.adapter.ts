import type { DocumentDefinition } from '@tinya-code/doc-engine';
import type { DocumentRendererAdapter, DocumentRenderInput } from '@tinya-code/gas-admin-ui';

/**
 * Lazy document renderer adapter: keeps `pdf-lib`, `@pdf-lib/fontkit`, and `qrcode`
 * completely out of the initial Angular bundle until the user clicks an export button.
 */
export class AppDocumentRendererAdapter implements DocumentRendererAdapter {
  private assetsPromise: Promise<unknown> | null = null;

  async exportPdf(input: DocumentRenderInput): Promise<void> {
    const { renderPdf, downloadPdf, createAssetResolver } = await import('@tinya-code/doc-engine/pdf');
    if (!this.assetsPromise) {
      this.assetsPromise = Promise.resolve(createAssetResolver({ cloudinaryOptimize: true }));
    }
    const assets = (await this.assetsPromise) as ReturnType<typeof createAssetResolver>;

    const result = await renderPdf(
      input.template as DocumentDefinition,
      {
        data: input.data,
        locale: input.locale,
        currency: input.currency,
        today: input.today,
      },
      {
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
