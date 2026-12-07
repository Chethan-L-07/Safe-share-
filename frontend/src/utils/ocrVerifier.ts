import { createWorker } from 'tesseract.js';
import { BoundingBox, DetectedField, FieldVerifyResult, VerifyAttemptLog } from '../types';
import { renderMaskedCanvas } from './canvasMasker';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image for verification.'));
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

function expandBox(box: BoundingBox, pad: number, imgW: number, imgH: number): BoundingBox {
  const nextX = Math.max(0, box.x - pad);
  const nextY = Math.max(0, box.y - pad);
  const right = Math.min(imgW, box.x + box.width + pad);
  const bottom = Math.min(imgH, box.y + box.height + pad);
  return {
    x: nextX,
    y: nextY,
    width: Math.max(4, right - nextX),
    height: Math.max(4, bottom - nextY),
  };
}

function computeAnchorCoverage(maskBox: BoundingBox, anchorBox: BoundingBox): number {
  const ix1 = Math.max(maskBox.x, anchorBox.x);
  const iy1 = Math.max(maskBox.y, anchorBox.y);
  const ix2 = Math.min(maskBox.x + maskBox.width, anchorBox.x + anchorBox.width);
  const iy2 = Math.min(maskBox.y + maskBox.height, anchorBox.y + anchorBox.height);
  const interArea = Math.max(0, ix2 - ix1) * Math.max(0, iy2 - iy1);
  const anchorArea = Math.max(1, anchorBox.width * anchorBox.height);
  return interArea / anchorArea;
}

/**
 * Measures what fraction of original foreground/ink pixels inside anchorBox
 * remain exposed outside the active maskBox (skipping pixels properly covered by solid black).
 */
function measureExposedForegroundRatio(
  origImg: HTMLImageElement,
  maskBox: BoundingBox,
  anchorBox: BoundingBox,
  maskMethod: string,
  imgW: number,
  imgH: number
): number {
  const ax = Math.max(0, Math.round(anchorBox.x));
  const ay = Math.max(0, Math.round(anchorBox.y));
  const aw = Math.max(2, Math.min(imgW - ax, Math.round(anchorBox.width)));
  const ah = Math.max(2, Math.min(imgH - ay, Math.round(anchorBox.height)));

  const cOrig = document.createElement('canvas');
  cOrig.width = aw;
  cOrig.height = ah;
  const ctxOrig = cOrig.getContext('2d');
  if (!ctxOrig) return 0;

  ctxOrig.drawImage(origImg, ax, ay, aw, ah, 0, 0, aw, ah);
  const d1 = ctxOrig.getImageData(0, 0, aw, ah).data;

  const mx1 = Math.round(maskBox.x);
  const my1 = Math.round(maskBox.y);
  const mx2 = Math.round(maskBox.x + maskBox.width);
  const my2 = Math.round(maskBox.y + maskBox.height);

  let foregroundPixels = 0;
  let exposedPixels = 0;

  for (let ly = 0; ly < ah; ly++) {
    const gy = ay + ly;
    for (let lx = 0; lx < aw; lx++) {
      const gx = ax + lx;
      const idx = (ly * aw + lx) * 4;
      const lum = (d1[idx] + d1[idx + 1] + d1[idx + 2]) / 3;

      if (lum < 210) {
        foregroundPixels += 1;
        const insideMask = gx >= mx1 && gx < mx2 && gy >= my1 && gy < my2;
        if (!insideMask) {
          exposedPixels += 1;
        }
      }
    }
  }

  if (foregroundPixels < 15) {
    // Fallback purely to geometric coverage if region is mostly light
    return maskMethod === 'black' ? Math.max(0, 1 - computeAnchorCoverage(maskBox, anchorBox)) : 0;
  }
  return exposedPixels / foregroundPixels;
}

/**
 * Closed-loop browser verification with clean snap-back auto-masking:
 * - If a user accidentally moved/shrunk a box away from its detected sensitive area,
 *   snaps the box cleanly BACK to the exact detected area (never creating huge messy overlaps).
 * - If blur/pixelate leaks characters, upgrades that region cleanly to Solid black box.
 */
export async function runClosedLoopBrowserVerification(
  originalUrl: string,
  initialFields: DetectedField[],
  onProgress?: (message: string) => void,
  maxIterations = 4
): Promise<{
  finalFields: DetectedField[];
  finalDataUrl: string;
  results: FieldVerifyResult[];
  attempts: VerifyAttemptLog[];
}> {
  let currentFields = initialFields.map((f) => ({
    ...f,
    bbox: { ...f.bbox },
    anchor_bbox: f.anchor_bbox ? { ...f.anchor_bbox } : undefined,
  }));

  const maskedCount = currentFields.filter((f) => f.masked).length;
  if (maskedCount === 0) {
    const { dataUrl } = await renderMaskedCanvas(originalUrl, currentFields);
    return {
      finalFields: currentFields,
      finalDataUrl: dataUrl,
      results: currentFields.map((f) => ({
        field_id: f.id,
        category: f.category,
        printed_label: f.printed_label,
        masked: false,
        mask_method: f.mask_method,
        status: 'UNMASKED',
        detail: 'Left unmasked by user selection.',
      })),
      attempts: [
        {
          iteration: 1,
          checkedCount: 0,
          failedCount: 0,
          action: 'No regions selected for masking.',
        },
      ],
    };
  }

  const origImg = await loadImage(originalUrl);
  const worker = await createWorker('eng');
  const attempts: VerifyAttemptLog[] = [];
  const escalatedReasons = new Map<string, { reason: string; kind: 'snap' | 'upgrade' | 'expand' }>();
  let finalDataUrl = '';
  let finalResults: FieldVerifyResult[] = [];

  try {
    for (let iteration = 1; iteration <= maxIterations; iteration++) {
      onProgress?.(
        iteration === 1
          ? 'Rendering masked image and running OCR + coverage verification...'
          : `Auto-pass ${iteration}: snapping & strengthening exposed regions...`
      );

      const { dataUrl } = await renderMaskedCanvas(originalUrl, currentFields);
      finalDataUrl = dataUrl;

      const maskedImg = await loadImage(dataUrl);
      const imgW = maskedImg.naturalWidth;
      const imgH = maskedImg.naturalHeight;

      const iterResults: FieldVerifyResult[] = [];
      const failedFixes = new Map<string, { reason: string; kind: 'snap' | 'upgrade' | 'expand' }>();
      let checked = 0;

      for (const field of currentFields) {
        if (!field.masked) {
          iterResults.push({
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
        onProgress?.(
          `Pass ${iteration}/${maxIterations} — checking field ${checked} of ${maskedCount}: ${field.category}`
        );

        // 1. Check whether user dragged/shrunk the box away from the sensitive region
        let failFix: { reason: string; kind: 'snap' | 'upgrade' | 'expand' } | null = null;

        if (field.anchor_bbox) {
          const exposedRatio = measureExposedForegroundRatio(
            origImg,
            field.bbox,
            field.anchor_bbox,
            field.mask_method,
            imgW,
            imgH
          );
          if (exposedRatio > 0.05) {
            failFix = {
              reason: 'Mask moved off the sensitive region — snapped cleanly back into place.',
              kind: 'snap',
            };
          }
        }

        // 2. Check OCR inside the masked region (catches weak blur/pixelate or edge leaks)
        if (!failFix) {
          const bx = Math.max(0, Math.round(field.bbox.x));
          const by = Math.max(0, Math.round(field.bbox.y));
          const bw = Math.max(4, Math.min(imgW - bx, Math.round(field.bbox.width)));
          const bh = Math.max(4, Math.min(imgH - by, Math.round(field.bbox.height)));

          const cropCanvas = buildContrastCrop(maskedImg, bx, by, bw, bh);
          const ocrOut = await worker.recognize(cropCanvas);
          const boxAlnum = (ocrOut.data.text || '').replace(/[^A-Za-z0-9]/g, '');

          const isVisualCode = field.category === 'QR Code' || field.category === 'Barcode';
          if (field.mask_method !== 'black' && (boxAlnum.length >= 1 || isVisualCode)) {
            failFix = {
              reason: `${field.category} could be read under ${field.mask_method} — switched to Solid black box.`,
              kind: 'upgrade',
            };
          } else if (boxAlnum.length >= 2) {
            failFix = {
              reason: 'Residual characters recovered at edge — adjusted box.',
              kind: 'expand',
            };
          }
        }

        if (failFix) {
          failedFixes.set(field.id, failFix);
          iterResults.push({
            field_id: field.id,
            category: field.category,
            printed_label: field.printed_label,
            masked: true,
            mask_method: field.mask_method,
            status: 'FAIL',
            detail: failFix.reason,
            escalated: escalatedReasons.has(field.id),
          });
        } else {
          const prevFix = escalatedReasons.get(field.id);
          iterResults.push({
            field_id: field.id,
            category: field.category,
            printed_label: field.printed_label,
            masked: true,
            mask_method: field.mask_method,
            status: 'PASS',
            detail: prevFix
              ? prevFix.reason
              : 'Zero exposed foreground content or recoverable characters.',
            escalated: Boolean(prevFix),
          });
        }
      }

      finalResults = iterResults;

      if (failedFixes.size === 0) {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: 0,
          action:
            iteration === 1
              ? 'All masked regions passed OCR and coverage verification.'
              : 'Exposed regions were automatically realigned to cover only the exact sensitive area.',
        });
        break;
      }

      if (iteration < maxIterations) {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: failedFixes.size,
          action: `${failedFixes.size} region(s) exposed or leaking; automatically fixing exact mask coverage.`,
        });

        currentFields = currentFields.map((field) => {
          const fix = failedFixes.get(field.id);
          if (!fix) return field;
          escalatedReasons.set(field.id, fix);

          if (fix.kind === 'snap' && field.anchor_bbox) {
            // Snap cleanly back onto the exact detected anchor_bbox (NO wide union mess)
            return {
              ...field,
              bbox: { ...field.anchor_bbox },
            };
          }
          if (fix.kind === 'upgrade') {
            return {
              ...field,
              mask_method: 'black',
            };
          }
          return {
            ...field,
            mask_method: 'black',
            bbox: expandBox(field.bbox, 4, imgW, imgH),
          };
        });
      } else {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: failedFixes.size,
          action: `Completed ${maxIterations} passes.`,
        });
      }
    }
  } finally {
    await worker.terminate();
  }

  return {
    finalFields: currentFields,
    finalDataUrl,
    results: finalResults,
    attempts,
  };
}
