import { compositeDocument } from './renderer.js';

export const EXPORT_FORMATS = [
  { id: 'image/png', ext: 'png', label: 'PNG', desc: 'Lossless · Transparency' },
  { id: 'image/jpeg', ext: 'jpg', label: 'JPG', desc: 'Small size · Photos' },
  { id: 'image/webp', ext: 'webp', label: 'WebP', desc: 'Modern · Best ratio' },
];

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function renderExportCanvas(doc, { width, height, mimeType, matteColor = '#ffffff' }) {
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(width));
  out.height = Math.max(1, Math.round(height));
  const ctx = out.getContext('2d');
  const scaleX = out.width / doc.width;
  const scaleY = out.height / doc.height;

  ctx.save();
  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = matteColor || '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
  }
  ctx.scale(scaleX, scaleY);
  compositeDocument(ctx, doc, {
    includeBackground: true,
    compareOriginal: false,
    matteColor: null,
    scale: 1,
  });
  ctx.restore();
  return out;
}

export function encodeDocument(doc, options) {
  const {
    mimeType = 'image/png',
    quality = 0.92,
    width = doc.width,
    height = doc.height,
    matteColor = '#ffffff',
  } = options;

  const canvas = renderExportCanvas(doc, { width, height, mimeType, matteColor });

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Browser could not encode ${mimeType}`));
          return;
        }
        resolve({ blob, width: canvas.width, height: canvas.height, sizeBytes: blob.size, canvas });
      },
      mimeType,
      mimeType === 'image/png' ? undefined : Math.max(0.1, Math.min(1, quality))
    );
  });
}

export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
