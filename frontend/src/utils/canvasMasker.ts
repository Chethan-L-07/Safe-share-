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

  // Offscreen helper canvas for blur / pixelation isolation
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
      // Expand sample source slightly, blur in isolation, then clip tightly
      const pad = 12;
      const sx = Math.max(0, x - pad);
      const sy = Math.max(0, y - pad);
      const sw = Math.min(w - sx, bw + pad * 2);
      const sh = Math.min(h - sy, bh + pad * 2);

      roiCanvas.width = sw;
      roiCanvas.height = sh;
      roiCtx.clearRect(0, 0, sw, sh);
      roiCtx.filter = 'blur(16px)';
      roiCtx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      roiCtx.filter = 'none';

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, bw, bh);
      ctx.clip();
      ctx.drawImage(roiCanvas, x - sx, y - sy, bw, bh, x, y, bw, bh);
      ctx.restore();
    } else if (field.mask_method === 'pixelate' && roiCtx) {
      const blockSize = Math.max(10, Math.round(Math.min(bw, bh) / 3));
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
