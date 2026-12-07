import { DetectedField } from '../types';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image in browser canvas.'));
    img.src = src;
  });
}

/**
 * Fast O(N) sliding-window separable box blur (3 passes approximate true Gaussian blur).
 * Clamps edge pixels instead of fading to transparent/grey so original tones blend naturally.
 */
function applyTrueGaussianBlur(imageData: ImageData, radius: number, passes = 3): ImageData {
  const { width: w, height: h, data } = imageData;
  const r = Math.max(2, Math.min(36, Math.round(radius)));
  const win = 2 * r + 1;
  const buf = new Uint8ClampedArray(data.length);

  for (let p = 0; p < passes; p++) {
    // Horizontal pass: data -> buf
    for (let y = 0; y < h; y++) {
      const rowOff = y * w * 4;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;

      for (let kx = -r; kx <= r; kx++) {
        const cx = Math.max(0, Math.min(w - 1, kx));
        const i = rowOff + cx * 4;
        sumR += data[i];
        sumG += data[i + 1];
        sumB += data[i + 2];
      }

      for (let x = 0; x < w; x++) {
        const out = rowOff + x * 4;
        buf[out] = Math.round(sumR / win);
        buf[out + 1] = Math.round(sumG / win);
        buf[out + 2] = Math.round(sumB / win);
        buf[out + 3] = 255;

        const left = Math.max(0, x - r);
        const right = Math.min(w - 1, x + r + 1);
        const li = rowOff + left * 4;
        const ri = rowOff + right * 4;
        sumR += data[ri] - data[li];
        sumG += data[ri + 1] - data[li + 1];
        sumB += data[ri + 2] - data[li + 2];
      }
    }

    // Vertical pass: buf -> data
    for (let x = 0; x < w; x++) {
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;

      for (let ky = -r; ky <= r; ky++) {
        const cy = Math.max(0, Math.min(h - 1, ky));
        const i = (cy * w + x) * 4;
        sumR += buf[i];
        sumG += buf[i + 1];
        sumB += buf[i + 2];
      }

      for (let y = 0; y < h; y++) {
        const out = (y * w + x) * 4;
        data[out] = Math.round(sumR / win);
        data[out + 1] = Math.round(sumG / win);
        data[out + 2] = Math.round(sumB / win);
        data[out + 3] = 255;

        const top = Math.max(0, y - r);
        const bottom = Math.min(h - 1, y + r + 1);
        const ti = (top * w + x) * 4;
        const bi = (bottom * w + x) * 4;
        sumR += buf[bi] - buf[ti];
        sumG += buf[bi + 1] - buf[ti + 1];
        sumB += buf[bi + 2] - buf[ti + 2];
      }
    }
  }

  return imageData;
}

/**
 * Renders the protected document strictly in browser memory onto an HTML5 canvas.
 */
export async function renderMaskedCanvas(
  imageSrc: string,
  fields: DetectedField[]
): Promise<{ canvas: HTMLCanvasElement; dataUrl: string; blob: Blob }> {
  const img = await loadImage(imageSrc);
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.');
  }

  ctx.drawImage(img, 0, 0, w, h);

  const roiCanvas = document.createElement('canvas');
  const roiCtx = roiCanvas.getContext('2d');

  for (const field of fields) {
    if (!field.masked) continue;

    const x = Math.max(0, Math.round(field.bbox.x));
    const y = Math.max(0, Math.round(field.bbox.y));
    const bw = Math.max(1, Math.min(w - x, Math.round(field.bbox.width)));
    const bh = Math.max(1, Math.min(h - y, Math.round(field.bbox.height)));

    if (bw <= 0 || bh <= 0) continue;

    if (field.mask_method === 'black') {
      ctx.save();
      ctx.fillStyle = '#000000';
      ctx.fillRect(x, y, bw, bh);
      ctx.restore();
    } else if (field.mask_method === 'blur' && roiCtx) {
      const pad = 20;
      const sx = Math.max(0, x - pad);
      const sy = Math.max(0, y - pad);
      const sw = Math.min(w - sx, bw + pad * 2);
      const sh = Math.min(h - sy, bh + pad * 2);

      roiCanvas.width = sw;
      roiCanvas.height = sh;
      roiCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const imgData = roiCtx.getImageData(0, 0, sw, sh);
      const blurRadius = Math.max(10, Math.min(28, Math.round(Math.min(bw, bh) * 0.35)));
      applyTrueGaussianBlur(imgData, blurRadius, 3);
      roiCtx.putImageData(imgData, 0, 0);

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, bw, bh);
      ctx.clip();
      ctx.drawImage(roiCanvas, x - sx, y - sy, bw, bh, x, y, bw, bh);
      ctx.restore();
    } else if (field.mask_method === 'pixelate' && roiCtx) {
      const blockSize = Math.max(12, Math.round(Math.min(bw, bh) / 2.5));
      const smallW = Math.max(1, Math.ceil(bw / blockSize));
      const smallH = Math.max(1, Math.ceil(bh / blockSize));

      roiCanvas.width = smallW;
      roiCanvas.height = smallH;
      roiCtx.clearRect(0, 0, smallW, smallH);
      roiCtx.imageSmoothingEnabled = true;
      roiCtx.drawImage(img, x, y, bw, bh, 0, 0, smallW, smallH);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(roiCanvas, 0, 0, smallW, smallH, x, y, bw, bh);
      ctx.restore();
    }
  }

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to export protected PNG.'));
    }, 'image/png');
  });

  return { canvas, dataUrl, blob };
}
