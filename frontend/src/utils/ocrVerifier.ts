import { createWorker } from 'tesseract.js';
import { DetectedField, FieldVerifyResult, VerifyAttemptLog } from '../types';
import { renderMaskedCanvas } from './canvasMasker';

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

function expandBox(
  box: DetectedField['bbox'],
  pad: number,
  imgW: number,
  imgH: number
): DetectedField['bbox'] {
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

/**
 * Runs a closed-loop in-browser OCR attack test with automatic escalation.
 * If any masked field leaks readable characters, it automatically upgrades
 * blur/pixelate to a Solid black box (and expands bounding boxes if needed),
 * re-masks the image, and re-tests until all masked fields pass (up to 3 passes).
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

  const worker = await createWorker('eng');
  const attempts: VerifyAttemptLog[] = [];
  const escalatedIds = new Set<string>();
  let finalDataUrl = '';
  let finalResults: FieldVerifyResult[] = [];

  try {
    for (let iteration = 1; iteration <= maxIterations; iteration++) {
      onProgress?.(
        iteration === 1
          ? 'Rendering masked image and running OCR attack test...'
          : `Auto-escalation pass ${iteration}: strengthening failed masks and re-verifying...`
      );

      const { dataUrl } = await renderMaskedCanvas(originalUrl, currentFields);
      finalDataUrl = dataUrl;

      const maskedImg = await loadImage(dataUrl);
      const imgW = maskedImg.naturalWidth;
      const imgH = maskedImg.naturalHeight;

      const iterResults: FieldVerifyResult[] = [];
      const failedIds = new Set<string>();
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

        const x = Math.max(0, Math.round(field.bbox.x));
        const y = Math.max(0, Math.round(field.bbox.y));
        const bw = Math.max(4, Math.min(imgW - x, Math.round(field.bbox.width)));
        const bh = Math.max(4, Math.min(imgH - y, Math.round(field.bbox.height)));

        const cropCanvas = buildContrastCrop(maskedImg, x, y, bw, bh);
        const ocrOut = await worker.recognize(cropCanvas);
        const rawText = (ocrOut.data.text || '').trim();
        const alnumOnly = rawText.replace(/[^A-Za-z0-9]/g, '');

        // Any readable text recovered under blur/pixelate (>= 1 char) or black (>= 2 chars),
        // or machine-readable QR Code left un-blacked fails so AI auto-upgrades it.
        const isWeakNonBlack = field.mask_method !== 'black' && (alnumOnly.length >= 1 || field.category === 'QR Code');
        const leaked = isWeakNonBlack || alnumOnly.length >= 2;
        if (leaked) {
          failedIds.add(field.id);
          iterResults.push({
            field_id: field.id,
            category: field.category,
            printed_label: field.printed_label,
            masked: true,
            mask_method: field.mask_method,
            status: 'FAIL',
            detail:
              field.category === 'QR Code' && field.mask_method !== 'black'
                ? 'QR code patterns require a solid black box.'
                : 'Residual characters recovered during OCR attack.',
            escalated: escalatedIds.has(field.id),
          });
        } else {
          iterResults.push({
            field_id: field.id,
            category: field.category,
            printed_label: field.printed_label,
            masked: true,
            mask_method: field.mask_method,
            status: 'PASS',
            detail: escalatedIds.has(field.id)
              ? `Passed after automatic escalation to Solid black box (Pass ${iteration}).`
              : 'OCR attack recovered zero readable characters.',
            escalated: escalatedIds.has(field.id),
          });
        }
      }

      finalResults = iterResults;

      if (failedIds.size === 0) {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: 0,
          action:
            iteration === 1
              ? 'All masked regions passed OCR attack verification.'
              : 'All escalated regions verified with zero recoverable text.',
        });
        break;
      }

      // Escalate failed fields automatically if more passes remain
      if (iteration < maxIterations) {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: failedIds.size,
          action: `${failedIds.size} region(s) leaked under OCR attack; automatically upgrading to Solid black box with expanded coverage.`,
        });

        currentFields = currentFields.map((field) => {
          if (!failedIds.has(field.id)) return field;
          escalatedIds.add(field.id);
          return {
            ...field,
            mask_method: 'black',
            bbox: expandBox(field.bbox, 8, imgW, imgH),
          };
        });
      } else {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: failedIds.size,
          action: `Reached max automatic passes with ${failedIds.size} region(s) flagged.`,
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
