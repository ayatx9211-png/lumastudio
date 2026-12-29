/**
 * Perceptual "redmean" RGB color distance scaled to roughly 0..255.
 * Produces significantly better background separation than Euclidean RGB
 * on studio gradients, greens, metallic silver edges, and warm skin tones.
 */
function colorDistance(r1, g1, b1, r2, g2, b2) {
  const rMean = (r1 + r2) * 0.5;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  const weightR = 2 + rMean / 256;
  const weightG = 4;
  const weightB = 2 + (255 - rMean) / 256;
  return Math.sqrt(weightR * dr * dr + weightG * dg * dg + weightB * db * db) / 3;
}

function sampleEdgeClusters(data, width, height) {
  const samples = [];
  const stepX = Math.max(1, Math.floor(width / 40));
  const stepY = Math.max(1, Math.floor(height / 40));
  const band = Math.max(2, Math.min(8, Math.floor(Math.min(width, height) * 0.02)));

  const push = (x, y) => {
    const idx = (y * width + x) * 4;
    if (data[idx + 3] < 200) return;
    samples.push([data[idx], data[idx + 1], data[idx + 2]]);
  };

  for (let x = 0; x < width; x += stepX) {
    push(x, Math.min(band, height - 1));
    push(x, Math.max(0, height - 1 - band));
  }
  for (let y = 0; y < height; y += stepY) {
    push(Math.min(band, width - 1), y);
    push(Math.max(0, width - 1 - band), y);
  }
  // Explicitly include corners with extra weight
  const corners = [
    [1, 1],
    [width - 2, 1],
    [1, height - 2],
    [width - 2, height - 2],
  ];
  for (const [cx, cy] of corners) {
    const x = Math.max(0, Math.min(width - 1, cx));
    const y = Math.max(0, Math.min(height - 1, cy));
    push(x, y);
    push(x, y);
    push(x, y);
  }

  if (!samples.length) return [];

  // Bucket into quantized bins to identify up to 4 dominant backdrop tones
  const bins = new Map();
  for (const [r, g, b] of samples) {
    const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
    let entry = bins.get(key);
    if (!entry) {
      entry = { r: 0, g: 0, b: 0, count: 0 };
      bins.set(key, entry);
    }
    entry.r += r;
    entry.g += g;
    entry.b += b;
    entry.count++;
  }

  const sorted = [...bins.values()].sort((a, b) => b.count - a.count);
  const clusters = [];
  for (const entry of sorted) {
    const cr = entry.r / entry.count;
    const cg = entry.g / entry.count;
    const cb = entry.b / entry.count;
    if (clusters.every((c) => colorDistance(cr, cg, cb, c[0], c[1], c[2]) > 14)) {
      clusters.push([cr, cg, cb]);
      if (clusters.length >= 4) break;
    }
  }
  return clusters;
}

function minClusterDistance(r, g, b, clusters) {
  let best = Infinity;
  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i];
    const d = colorDistance(r, g, b, c[0], c[1], c[2]);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Automatic smart background removal using edge-sampled dominant color clusters,
 * flood fill (or global color match), soft alpha feathering, and edge defringing.
 */
export function autoRemoveBackground(canvas, options = {}) {
  const {
    tolerance = 34,
    feather = 16,
    contiguous = true,
    defringe = true,
  } = options;

  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, width, height);
  const data = img.data;

  const clusters = sampleEdgeClusters(data, width, height);
  if (!clusters.length) return { removedRatio: 0, clusters: [] };

  const totalPixels = width * height;
  const hardLimit = Math.max(4, tolerance);
  const softLimit = hardLimit + Math.max(0, feather);
  const softSpan = Math.max(1, softLimit - hardLimit);

  // Float mask of alpha multiplier (0 = remove, 1 = keep)
  const keepMask = new Float32Array(totalPixels);
  keepMask.fill(1);

  if (contiguous) {
    const visited = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const enqueueIfBg = (x, y, prevR, prevG, prevB, hasPrev) => {
      const idx = y * width + x;
      if (visited[idx]) return;
      const p = idx * 4;
      const a = data[p + 3];
      if (a === 0) {
        visited[idx] = 1;
        keepMask[idx] = 0;
        queue[tail++] = idx;
        return;
      }
      const r = data[p];
      const g = data[p + 1];
      const b = data[p + 2];
      const dist = minClusterDistance(r, g, b, clusters);
      const localOk = !hasPrev || colorDistance(r, g, b, prevR, prevG, prevB) <= Math.max(18, tolerance * 0.72);
      if (dist <= hardLimit && localOk) {
        visited[idx] = 1;
        keepMask[idx] = 0;
        queue[tail++] = idx;
      } else if (dist <= softLimit && localOk) {
        visited[idx] = 1;
        const alpha = (dist - hardLimit) / softSpan;
        keepMask[idx] = Math.min(keepMask[idx], alpha);
      }
    };

    for (let x = 0; x < width; x++) {
      enqueueIfBg(x, 0, 0, 0, 0, false);
      enqueueIfBg(x, height - 1, 0, 0, 0, false);
    }
    for (let y = 1; y < height - 1; y++) {
      enqueueIfBg(0, y, 0, 0, 0, false);
      enqueueIfBg(width - 1, y, 0, 0, 0, false);
    }

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % width;
      const y = (idx - x) / width;
      const p = idx * 4;
      const pr = data[p];
      const pg = data[p + 1];
      const pb = data[p + 2];
      const hasPrev = data[p + 3] > 0;

      if (x > 0) enqueueIfBg(x - 1, y, pr, pg, pb, hasPrev);
      if (x < width - 1) enqueueIfBg(x + 1, y, pr, pg, pb, hasPrev);
      if (y > 0) enqueueIfBg(x, y - 1, pr, pg, pb, hasPrev);
      if (y < height - 1) enqueueIfBg(x, y + 1, pr, pg, pb, hasPrev);
    }
  } else {
    for (let idx = 0; idx < totalPixels; idx++) {
      const p = idx * 4;
      if (data[p + 3] === 0) {
        keepMask[idx] = 0;
        continue;
      }
      const dist = minClusterDistance(data[p], data[p + 1], data[p + 2], clusters);
      if (dist <= hardLimit) {
        keepMask[idx] = 0;
      } else if (dist <= softLimit) {
        keepMask[idx] = (dist - hardLimit) / softSpan;
      }
    }
  }

  let removed = 0;
  for (let idx = 0; idx < totalPixels; idx++) {
    const p = idx * 4;
    const m = keepMask[idx];
    if (m <= 0.01) {
      if (data[p + 3] > 0) removed++;
      data[p + 3] = 0;
    } else if (m < 0.999) {
      data[p + 3] = Math.round(data[p + 3] * m);
      if (defringe) {
        // Pull edge spill softly toward pixel luminance to minimize color fringe halo
        const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
        const pull = (1 - m) * 0.55;
        data[p] = Math.round(data[p] * (1 - pull) + lum * pull);
        data[p + 1] = Math.round(data[p + 1] * (1 - pull) + lum * pull);
        data[p + 2] = Math.round(data[p + 2] * (1 - pull) + lum * pull);
      }
    }
  }

  // Optional 1-pixel rim decontamination for crisp studio cutouts
  if (defringe) {
    const copy = new Uint8ClampedArray(data);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const p = idx * 4;
        if (copy[p + 3] < 40) continue;
        const touchesEmpty =
          copy[p - 4 + 3] < 32 ||
          copy[p + 4 + 3] < 32 ||
          copy[(idx - width) * 4 + 3] < 32 ||
          copy[(idx + width) * 4 + 3] < 32;
        if (!touchesEmpty) continue;
        const dist = minClusterDistance(copy[p], copy[p + 1], copy[p + 2], clusters);
        if (dist < softLimit + 18) {
          const lum = 0.299 * copy[p] + 0.587 * copy[p + 1] + 0.114 * copy[p + 2];
          data[p] = Math.round(copy[p] * 0.5 + lum * 0.5);
          data[p + 1] = Math.round(copy[p + 1] * 0.5 + lum * 0.5);
          data[p + 2] = Math.round(copy[p + 2] * 0.5 + lum * 0.5);
          data[p + 3] = Math.round(copy[p + 3] * 0.85);
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return { removedRatio: removed / totalPixels, clusters };
}

/**
 * Click-to-remove color matching the pixel at (startX, startY).
 */
export function removeColorAtPoint(canvas, startX, startY, options = {}) {
  const { tolerance = 34, feather = 16, contiguous = true, defringe = true } = options;
  const width = canvas.width;
  const height = canvas.height;
  const sx = Math.max(0, Math.min(width - 1, Math.round(startX)));
  const sy = Math.max(0, Math.min(height - 1, Math.round(startY)));

  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, width, height);
  const data = img.data;
  const seedIdx = (sy * width + sx) * 4;
  if (data[seedIdx + 3] === 0) return 0;

  const tr = data[seedIdx];
  const tg = data[seedIdx + 1];
  const tb = data[seedIdx + 2];
  const hardLimit = Math.max(4, tolerance);
  const softLimit = hardLimit + Math.max(0, feather);
  const softSpan = Math.max(1, softLimit - hardLimit);
  const totalPixels = width * height;
  let removed = 0;

  if (contiguous) {
    const visited = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;
    const start = sy * width + sx;
    visited[start] = 1;
    queue[tail++] = start;

    while (head < tail) {
      const idx = queue[head++];
      const p = idx * 4;
      const dist = colorDistance(data[p], data[p + 1], data[p + 2], tr, tg, tb);
      if (dist <= hardLimit) {
        if (data[p + 3] > 0) removed++;
        data[p + 3] = 0;
        const x = idx % width;
        const y = (idx - x) / width;
        if (x > 0 && !visited[idx - 1]) { visited[idx - 1] = 1; queue[tail++] = idx - 1; }
        if (x < width - 1 && !visited[idx + 1]) { visited[idx + 1] = 1; queue[tail++] = idx + 1; }
        if (y > 0 && !visited[idx - width]) { visited[idx - width] = 1; queue[tail++] = idx - width; }
        if (y < height - 1 && !visited[idx + width]) { visited[idx + width] = 1; queue[tail++] = idx + width; }
      } else if (dist <= softLimit) {
        const m = (dist - hardLimit) / softSpan;
        data[p + 3] = Math.round(data[p + 3] * m);
        if (defringe) {
          const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
          data[p] = Math.round(data[p] * m + lum * (1 - m));
          data[p + 1] = Math.round(data[p + 1] * m + lum * (1 - m));
          data[p + 2] = Math.round(data[p + 2] * m + lum * (1 - m));
        }
      }
    }
  } else {
    for (let idx = 0; idx < totalPixels; idx++) {
      const p = idx * 4;
      if (data[p + 3] === 0) continue;
      const dist = colorDistance(data[p], data[p + 1], data[p + 2], tr, tg, tb);
      if (dist <= hardLimit) {
        data[p + 3] = 0;
        removed++;
      } else if (dist <= softLimit) {
        const m = (dist - hardLimit) / softSpan;
        data[p + 3] = Math.round(data[p + 3] * m);
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return removed;
}

/**
 * Restore pixels from layer.originalCanvas inside a circular brush stamp.
 */
export function stampRestoreBrush(destCanvas, originalCanvas, x, y, radius, hardness = 0.7, opacity = 1) {
  if (!originalCanvas) return;
  const stampSize = Math.ceil(radius * 2 + 4);
  const stamp = document.createElement('canvas');
  stamp.width = stampSize;
  stamp.height = stampSize;
  const sctx = stamp.getContext('2d');
  const cx = stampSize / 2;
  const cy = stampSize / 2;

  const grad = sctx.createRadialGradient(cx, cy, radius * Math.max(0.01, hardness * 0.9), cx, cy, radius);
  grad.addColorStop(0, `rgba(255,255,255,${opacity})`);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  sctx.fillStyle = grad;
  sctx.beginPath();
  sctx.arc(cx, cy, radius, 0, Math.PI * 2);
  sctx.fill();

  // Keep only original pixels inside the soft stamp
  sctx.globalCompositeOperation = 'source-in';
  sctx.drawImage(
    originalCanvas,
    x - cx,
    y - cy,
    stampSize,
    stampSize,
    0,
    0,
    stampSize,
    stampSize
  );

  const dctx = destCanvas.getContext('2d');
  dctx.drawImage(stamp, x - cx, y - cy);
}
