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

function expandBoxEdges(
  box: BoundingBox,
  pad: { top?: number; bottom?: number; left?: number; right?: number },
  imgW: number,
  imgH: number
): BoundingBox {
  const nextX = Math.max(0, box.x - (pad.left || 0));
  const nextY = Math.max(0, box.y - (pad.top || 0));
  const right = Math.min(imgW, box.x + box.width + (pad.right || 0));
  const bottom = Math.min(imgH, box.y + box.height + (pad.bottom || 0));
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
 * remain exposed outside the active maskBox.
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
    return maskMethod === 'black' ? Math.max(0, 1 - computeAnchorCoverage(maskBox, anchorBox)) : 0;
  }
  return exposedPixels / foregroundPixels;
}

/**
 * Inspects a tight 3px strip immediately outside each of the 4 borders of maskBox
 * on the original image to catch characters cut in half (e.g. top half of phone digits
 * sticking above a too-low mask box), while ignoring straight table grid lines (>82% dark).
 */
function findClippedTextEdges(
  origImg: HTMLImageElement,
  maskBox: BoundingBox,
  imgW: number,
  imgH: number
): { top: boolean; bottom: boolean; left: boolean; right: boolean } {
  const bx = Math.max(0, Math.round(maskBox.x));
  const by = Math.max(0, Math.round(maskBox.y));
  const bw = Math.max(4, Math.min(imgW - bx, Math.round(maskBox.width)));
  const bh = Math.max(4, Math.min(imgH - by, Math.round(maskBox.height)));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return { top: false, bottom: false, left: false, right: false };

  const hasTextStrokeInHorizontalStrip = (sx: number, sy: number, sw: number, sh: number) => {
    if (sw < 6 || sh < 1) return false;
    canvas.width = sw;
    canvas.height = sh;
    ctx.drawImage(origImg, sx, sy, sw, sh, 0, 0, sw, sh);
    const data = ctx.getImageData(0, 0, sw, sh).data;

    let colsWithInk = 0;
    for (let x = 0; x < sw; x++) {
      let colDark = false;
      for (let y = 0; y < sh; y++) {
        const i = (y * sw + x) * 4;
        if ((data[i] + data[i + 1] + data[i + 2]) / 3 < 155) {
          colDark = true;
          break;
        }
      }
      if (colDark) colsWithInk += 1;
    }
    const ratio = colsWithInk / sw;
    return ratio >= 0.06 && ratio <= 0.80;
  };

  const hasTextStrokeInVerticalStrip = (sx: number, sy: number, sw: number, sh: number) => {
    if (sw < 1 || sh < 6) return false;
    canvas.width = sw;
    canvas.height = sh;
    ctx.drawImage(origImg, sx, sy, sw, sh, 0, 0, sw, sh);
    const data = ctx.getImageData(0, 0, sw, sh).data;

    let rowsWithInk = 0;
    for (let y = 0; y < sh; y++) {
      let rowDark = false;
      for (let x = 0; x < sw; x++) {
        const i = (y * sw + x) * 4;
        if ((data[i] + data[i + 1] + data[i + 2]) / 3 < 155) {
          rowDark = true;
          break;
        }
      }
      if (rowDark) rowsWithInk += 1;
    }
    const ratio = rowsWithInk / sh;
    return ratio >= 0.10 && ratio <= 0.80;
  };

  const strip = 3;
  return {
    top: by > strip && hasTextStrokeInHorizontalStrip(bx, by - strip, bw, strip),
    bottom: by + bh + strip < imgH && hasTextStrokeInHorizontalStrip(bx, by + bh, bw, strip),
    left: bx > strip && hasTextStrokeInVerticalStrip(bx - strip, by, strip, bh),
    right: bx + bw + strip < imgW && hasTextStrokeInVerticalStrip(bx + bw, by, strip, bh),
  };
}

/**
 * Closed-loop browser verification with clean snap-back and clipped-edge expansion:
 * - Snaps misplaced boxes back onto detected anchor regions (no messy overlap).
 * - Detects half-clipped characters along any mask border (e.g. top half of phone digits)
 *   and expands only that edge until clear.
 * - Upgrades blur/pixelate leaks cleanly to Solid black box.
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
  const edgeExpandedTotals = new Map<string, { top: number; bottom: number; left: number; right: number }>();
  let finalDataUrl = '';
  let finalResults: FieldVerifyResult[] = [];

  try {
    for (let iteration = 1; iteration <= maxIterations; iteration++) {
      onProgress?.(
        iteration === 1
          ? 'Rendering masked image and running OCR + edge-bleed verification...'
          : `Auto-pass ${iteration}: expanding clipped edges and re-verifying...`
      );

      const { dataUrl } = await renderMaskedCanvas(originalUrl, currentFields);
      finalDataUrl = dataUrl;

      const maskedImg = await loadImage(dataUrl);
      const imgW = maskedImg.naturalWidth;
      const imgH = maskedImg.naturalHeight;

      const iterResults: FieldVerifyResult[] = [];
      const pendingFixes = new Map<
        string,
        { reason: string; kind: 'snap' | 'upgrade' | 'clip'; clipPad?: { top: number; bottom: number; left: number; right: number } }
      >();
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

        const isVisualElement = ['Photo', 'Signature', 'QR Code', 'Barcode'].includes(field.category);
        let fix: {
          reason: string;
          kind: 'snap' | 'upgrade' | 'clip';
          clipPad?: { top: number; bottom: number; left: number; right: number };
        } | null = null;

        // 1. Check whether user dragged/shrunk the box away from its detected anchor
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
            fix = {
              reason: 'Mask moved off the sensitive region — snapped cleanly back into place.',
              kind: 'snap',
            };
          }
        }

        // 2. Check for clipped/half-visible characters on box borders (text fields only, capped at 16px/edge)
        if (!fix && !isVisualElement && iteration < maxIterations) {
          const clipped = findClippedTextEdges(origImg, field.bbox, imgW, imgH);
          const prevPad = edgeExpandedTotals.get(field.id) || { top: 0, bottom: 0, left: 0, right: 0 };
          const addTop = clipped.top && prevPad.top < 16 ? 6 : 0;
          const addBottom = clipped.bottom && prevPad.bottom < 16 ? 5 : 0;
          const addLeft = clipped.left && prevPad.left < 16 ? 6 : 0;
          const addRight = clipped.right && prevPad.right < 16 ? 6 : 0;

          if (addTop || addBottom || addLeft || addRight) {
            edgeExpandedTotals.set(field.id, {
              top: prevPad.top + addTop,
              bottom: prevPad.bottom + addBottom,
              left: prevPad.left + addLeft,
              right: prevPad.right + addRight,
            });
            fix = {
              reason: 'Partial character strokes touched mask border — automatically widened box.',
              kind: 'clip',
              clipPad: { top: addTop, bottom: addBottom, left: addLeft, right: addRight },
            };
          }
        }

        // 3. Check OCR inside the masked region (catches readable blur/pixelate or residual chars)
        if (!fix) {
          const bx = Math.max(0, Math.round(field.bbox.x));
          const by = Math.max(0, Math.round(field.bbox.y));
          const bw = Math.max(4, Math.min(imgW - bx, Math.round(field.bbox.width)));
          const bh = Math.max(4, Math.min(imgH - by, Math.round(field.bbox.height)));

          const cropCanvas = buildContrastCrop(maskedImg, bx, by, bw, bh);
          const ocrOut = await worker.recognize(cropCanvas);
          const boxAlnum = (ocrOut.data.text || '').replace(/[^A-Za-z0-9]/g, '');

          const isVisualCode = field.category === 'QR Code' || field.category === 'Barcode';
          if (field.mask_method !== 'black' && (boxAlnum.length >= 1 || isVisualCode)) {
            fix = {
              reason: `${field.category} could be read under ${field.mask_method} — switched to Solid black box.`,
              kind: 'upgrade',
            };
          } else if (boxAlnum.length >= 2) {
            fix = {
              reason: 'Residual characters recovered at edge — adjusted box.',
              kind: 'clip',
              clipPad: { top: 4, bottom: 4, left: 4, right: 4 },
            };
          }
        }

        if (fix) {
          pendingFixes.set(field.id, fix);
          iterResults.push({
            field_id: field.id,
            category: field.category,
            printed_label: field.printed_label,
            masked: true,
            mask_method: field.mask_method,
            status: 'FAIL',
            detail: fix.reason,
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
              ? prevReason
              : 'Zero exposed foreground content or recoverable characters.',
            escalated: Boolean(prevReason),
          });
        }
      }

      finalResults = iterResults;

      if (pendingFixes.size === 0) {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: 0,
          action:
            iteration === 1
              ? 'All masked regions passed OCR and edge-bleed verification.'
              : 'Clipped or leaking regions were automatically corrected and verified.',
        });
        break;
      }

      if (iteration < maxIterations) {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: pendingFixes.size,
          action: `${pendingFixes.size} region(s) showed partial exposure or leaks; automatically adjusting coverage.`,
        });

        currentFields = currentFields.map((field) => {
          const fix = pendingFixes.get(field.id);
          if (!fix) return field;
          escalatedReasons.set(field.id, fix.reason);

          if (fix.kind === 'snap' && field.anchor_bbox) {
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
            bbox: expandBoxEdges(field.bbox, fix.clipPad || {}, imgW, imgH),
          };
        });
      } else {
        attempts.push({
          iteration,
          checkedCount: checked,
          failedCount: pendingFixes.size,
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
