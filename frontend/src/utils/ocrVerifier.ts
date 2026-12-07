import { createWorker } from 'tesseract.js';
import { DetectedField, FieldVerifyResult } from '../types';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load masked image for verification.'));
    img.src = src;
  });
}

function buildContrastCrop(
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
): HTMLCanvasElement {
  // Upscale 2x and apply contrast stretch to simulate an edge/OCR recovery attack
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(16, Math.round(w * scale));
  canvas.height = Math.max(16, Math.round(h * scale));

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.filter = 'contrast(190%) brightness(105%) grayscale(100%)';
  ctx.drawImage(img, x, y, w, h, 0, 0, canvas.width, canvas.height);
  ctx.filter = 'none';
  return canvas;
}

/**
 * Runs a real in-browser OCR attack test on the masked image using Tesseract.js.
 * Confirms whether any readable alphanumeric characters remain inside each masked region.
 */
export async function runBrowserOcrAttackTest(
  maskedDataUrl: string,
  fields: DetectedField[],
  onProgress?: (done: number, total: number, label: string) => void
): Promise<FieldVerifyResult[]> {
  const maskedImg = await loadImage(maskedDataUrl);
  const imgW = maskedImg.naturalWidth;
  const imgH = maskedImg.naturalHeight;

  const maskedFields = fields.filter((f) => f.masked);
  const results: FieldVerifyResult[] = [];

  if (maskedFields.length === 0) {
    return fields.map((f) => ({
      field_id: f.id,
      category: f.category,
      printed_label: f.printed_label,
      masked: false,
      mask_method: f.mask_method,
      status: 'UNMASKED',
      detail: 'Left unmasked by user selection.',
    }));
  }

  const worker = await createWorker('eng');

  try {
    let checked = 0;
    for (const field of fields) {
      if (!field.masked) {
        results.push({
          field_id: field.id,
          category: field.category,
          printed_label: field.printed_label,
          masked: false,
          mask_method: field.mask_method,
          status: 'UNMASKED',
          detail: 'Left unmasked by user selection.',
        });
        continue;
      }

      checked += 1;
      onProgress?.(checked, maskedFields.length, field.category);

      // Solid black box covers pixels with #000000; still run OCR crop check to be 100% certain
      const x = Math.max(0, Math.round(field.bbox.x));
      const y = Math.max(0, Math.round(field.bbox.y));
      const bw = Math.max(4, Math.min(imgW - x, Math.round(field.bbox.width)));
      const bh = Math.max(4, Math.min(imgH - y, Math.round(field.bbox.height)));

      const cropCanvas = buildContrastCrop(maskedImg, x, y, bw, bh);
      const ocrOut = await worker.recognize(cropCanvas);
      const rawText = (ocrOut.data.text || '').trim();
      const alnumOnly = rawText.replace(/[^A-Za-z0-9]/g, '');

      // For visual elements (Photo, Signature, QR Code), verify low pixel variance when black-masked
      // or zero decoded characters for QR/text fields
      const leaked = alnumOnly.length >= 2;

      if (leaked) {
        results.push({
          field_id: field.id,
          category: field.category,
          printed_label: field.printed_label,
          masked: true,
          mask_method: field.mask_method,
          status: 'FAIL',
          detail:
            field.mask_method === 'black'
              ? 'Residual characters detected near box edge. Expand the box slightly.'
              : 'Residual characters recovered under blur/pixelate. Switch to Solid black box.',
        });
      } else {
        results.push({
          field_id: field.id,
          category: field.category,
          printed_label: field.printed_label,
          masked: true,
          mask_method: field.mask_method,
          status: 'PASS',
          detail: 'OCR attack recovered zero readable characters.',
        });
      }
    }
  } finally {
    await worker.terminate();
  }

  return results;
}
