import { COLORS } from '../constants';

export interface ReceiptExportResult {
  dataUrl: string;
  downloaded: boolean;
}

/**
 * Exports a receipt DOM node as a crisp PNG (pixelRatio 3).
 * Waits for fonts to settle and renders twice, using the second output
 * to ensure bundled fonts and inline SVG strips render reliably on Safari/Chrome.
 */
export async function exportReceiptPng(
  node: HTMLElement,
  fileName: string,
): Promise<ReceiptExportResult> {
  const { toPng } = await import('html-to-image');

  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const options = {
    pixelRatio: 3,
    cacheBust: true,
    backgroundColor: COLORS.rodeoDust,
  };

  // First pass warms font/SVG layout in canvas; second pass captures cleanly
  await toPng(node, options);
  const dataUrl = await toPng(node, options);

  const isIos =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !('MSStream' in window);

  const link = document.createElement('a');
  const supportsDownload = 'download' in link && !isIos;

  const safeBase = fileName
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  const safeFileName = safeBase || 'hisab-buddy-invoice';

  if (supportsDownload) {
    link.href = dataUrl;
    link.download = `${safeFileName}.png`;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return { dataUrl, downloaded: true };
  }

  return { dataUrl, downloaded: false };
}
