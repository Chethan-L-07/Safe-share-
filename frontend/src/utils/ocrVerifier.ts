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

function unionBoxes(a: BoundingBox, b: BoundingBox): BoundingBox {
  const minX = Math.min(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxX = Math.max(a.x + a.width, b.x + b.width);
  const maxY = Math.max(a.y + a.height, b.y + b.height);
  return {
    x: minX,
    y: minY,
    width: Math.max(4, maxX - minX),
    height: Math.max(4, maxY - minY),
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
 * Checks whether any non-white / dark foreground pixels inside anchorBox remain unmasked
 * and identical to the original image (catches moved/shrunk QR, Barcode, Photo, or text boxes).
 */
function measureExposedForegroundRatio(
  origImg: HTMLImageElement,
  maskedImg: HTMLImageElement,
  anchorBox: BoundingBox,
  imgW: number,
  imgH: number
): number {
  const x = Math.max(0, Math.round(anchorBox.x));
  const y = Math.max(0, Math.round(anchorBox.y));
  const w = Math.max(2, Math.min(imgW - x, Math.round(anchorBox.width)));
  const h = Math.max(2, Math.min(imgH - y, Math.round(anchorBox.height)));

  const cOrig = document.createElement('canvas');
  const cMask = document.createElement('canvas');
  cOrig.width = cMask.width = w;
  cOrig.height = cMask.height = h;

  const ctxOrig = cOrig.getContext('2d');
  const ctxMask = cMask.getContext('2d');
  if (!ctxOrig || !ctxMask) return 0;

  ctxOrig.drawImage(origImg, x, y, w, h, 0, 0, w, h);
  ctxMask.drawImage(maskedImg, x, y, w, h, 0, 0, w, h);

  const d1 = ctxOrig.getImageData(0, 0, w, h).data;
  const d2 = ctxMask.getImageData(0, 0, w, h).data;

  let foregroundPixels = 0;
  let unmaskedForeground = 0;

  for (let i = 0; i < d1.length; i += 4) {
    const lum = (d1[i] + d1[i + 1] + d1[i + 2]) / 3;
    if (lum < 210) {
      foregroundPixels += 1;
      const diff =
        Math.abs(d1[i] - d2[i]) +
        Math.abs(d1[i + 1] - d2[i + 1]) +
        Math.abs(d1[i + 2] - d2[i + 2]);
      if (diff <= 15) {
        unmaskedForeground += 1;
      }
    }
  }

  if (foregroundPixels < 15) return 0;
  return unmaskedForeground / foregroundPixels;
}

/**
 * Closed-loop browser verification with automatic recovery:
 * - Checks both the user's placed mask box AND the detected sensitive anchor region.
 * - If a user accidentally moved/resized a box away from the sensitive region,
 *   or if blur/pixelate leaked readable characters, automatically restores coverage
 *   with a solid black box and re-verifies until 0 exposed leaks remain.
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
  const escalatedReasons = new Map<string, string>();
  let finalDataUrl = '';
  let finalResults: FieldVerifyResult[] = [];

  try {
    for (let iteration = 1; iteration <= maxIterations; iteration++) {
      onProgress?.(
        iteration === 1
          ? 'Rendering masked image and running OCR + coverage attack test...'
          : `Auto-escalation pass ${iteration}: re-masking exposed regions and re-verifying...`
      );

      const { dataUrl } = await renderMaskedCanvas(originalUrl, currentFields);
      finalDataUrl = dataUrl;

      const maskedImg = await loadImage(dataUrl);
      const imgW = maskedImg.naturalWidth;
      const imgH = maskedImg.naturalHeight;

      const iterResults: FieldVerifyResult[] = [];
      const failedReasons = new Map<string, string>();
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
          `Pass ${iteration}/${maxIterations} — verifying field ${checked} of ${maskedCount}: ${field.category}`
        );

        // 1. Check current mask box with contrast-enhanced OCR
        const bx = Math.max(0, Math.round(field.bbox.x));
        const by = Math.max(0, Math.round(field.bbox.y));
        const bw = Math.max(4, Math.min(imgW - bx, Math.round(field.bbox.width)));
        const bh = Math.max(4, Math.min(imgH - by, Math.round(field.bbox.height)));

        const cropCanvas = buildContrastCrop(maskedImg, bx, by, bw, bh);
        const ocrOut = await worker.recognize(cropCanvas);
        const boxAlnum = (ocrOut.data.text || '').replace(/[^A-Za-z0-9]/g, '');

        const isVisualCode = field.category === 'QR Code' || field.category === 'Barcode';
        const weakNonBlack = field.mask_method !== 'black' && (boxAlnum.length >= 1 || isVisualCode);

        let failReason: string | null = null;
        if (isVisualCode && field.mask_method !== 'black') {
          failReason = `${field.category} patterns require a solid black box.`;
        } else if (weakNonBlack || boxAlnum.length >= 2) {
          failReason = 'Residual characters recovered inside masked box.';
        }

        // 2. Check original detected anchor region so moved/shrunk boxes cannot leave PII exposed
        if (!failReason && field.anchor_bbox) {
          const coverage = computeAnchorCoverage(field.bbox, field.anchor_bbox);
          const exposedRatio = measureExposedForegroundRatio(
            origImg,
            maskedImg,
            field.anchor_bbox,
            imgW,
            imgH
          );

          if (coverage < 0.88 || exposedRatio > 0.12) {
            failReason = 'Sensitive region remained partially exposed after box adjustment.';
          } else {
            const ax = Math.max(0, Math.round(field.anchor_bbox.x));
            const ay = Math.max(0, Math.round(field.anchor_bbox.y));
            const aw = Math.max(4, Math.min(imgW - ax, Math.round(field.anchor_bbox.width)));
            const ah = Math.max(4, Math.min(imgH - ay, Math.round(field.anchor_bbox.height)));
            const anchorCrop = buildContrastCrop(maskedImg, ax, ay, aw, ah);
            const anchorOcr = await worker.recognize(anchorCrop);
            const anchorAlnum = (anchorOcr.data.text || '').replace(/[^A-Za-z0-9]/g, '');
            if (anchorAlnum.length >= 2) {
              failReason = 'Exposed characters detected inside original sensitive region.';
            }
          }
        }

        if (failReason) {
          failedReasons.set(field.id, failReason);
          iterResults.push({
            field_id: field.id,
            category: field.category,
            printed_label: field.printed_label,
            masked: true,
            mask_method: field.mask_method,
            status: 'FAIL',
            detail: failReason,
            escalated: escalatedReasons.has(field.id),
          });
        } else {
          const prevReason = escalatedReasons.get(field.id);
          iterResults.push({
            field_id: field.id,
            category: field.category,
            printed_label: field.printed_label,
            masked: true,
            mask_method: field.mask_method,
            status: 'PASS',
            detail: prevReason
              ? `Auto-corrected (${prevReason.replace(/\.$/, '')}) and verified.`
              : 'Zero exposed content or recoverable characters.',
            escalated: Boolean(prevReason),
          });
        }
      }

      finalResults = iterResults;

      if (failedReasons.size === 0) {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: 0,
          action:
            iteration === 1
              ? 'All masked regions passed OCR and coverage verification.'
              : 'Exposed or leaking regions were automatically re-masked and verified.',
        });
        break;
      }

      if (iteration < maxIterations) {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: failedReasons.size,
          action: `${failedReasons.size} region(s) failed verification; automatically restoring full coverage with Solid black box.`,
        });

        currentFields = currentFields.map((field) => {
          const reason = failedReasons.get(field.id);
          if (!reason) return field;
          escalatedReasons.set(field.id, reason);

          const paddedBox = expandBox(field.bbox, 6, imgW, imgH);
          const restoredBox = field.anchor_bbox
            ? unionBoxes(paddedBox, expandBox(field.anchor_bbox, 4, imgW, imgH))
            : paddedBox;

          return {
            ...field,
            mask_method: 'black',
            bbox: restoredBox,
          };
        });
      } else {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: failedReasons.size,
          action: `Reached maximum passes with ${failedReasons.size} region(s) still flagged.`,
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
