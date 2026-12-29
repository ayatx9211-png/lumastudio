import { createDefaultAdjustments } from './state.js';

export const ADJUSTMENT_CONTROLS = [
  { key: 'brightness', label: 'Brightness', min: -100, max: 100, step: 1, unit: '' },
  { key: 'contrast', label: 'Contrast', min: -100, max: 100, step: 1, unit: '' },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100, step: 1, unit: '' },
  { key: 'exposure', label: 'Exposure', min: -100, max: 100, step: 1, unit: '' },
  { key: 'temperature', label: 'Warmth', min: -100, max: 100, step: 1, unit: '' },
  { key: 'tint', label: 'Tint', min: -100, max: 100, step: 1, unit: '' },
  { key: 'hue', label: 'Hue Shift', min: -180, max: 180, step: 1, unit: '°' },
  { key: 'sharpness', label: 'Sharpness', min: 0, max: 100, step: 1, unit: '' },
  { key: 'blur', label: 'Blur', min: 0, max: 30, step: 0.5, unit: 'px' },
  { key: 'vignette', label: 'Vignette', min: 0, max: 100, step: 1, unit: '' },
  { key: 'grain', label: 'Film Grain', min: 0, max: 100, step: 1, unit: '' },
  { key: 'sepia', label: 'Sepia', min: 0, max: 100, step: 1, unit: '' },
  { key: 'grayscale', label: 'Grayscale', min: 0, max: 100, step: 1, unit: '' },
  { key: 'invert', label: 'Invert', min: 0, max: 100, step: 1, unit: '' },
];

export const FILTER_PRESETS = [
  { id: 'original', name: 'Original', values: {} },
  { id: 'vivid', name: 'Vivid', values: { brightness: 6, contrast: 18, saturation: 32, sharpness: 16 } },
  { id: 'cinematic', name: 'Cinematic', values: { contrast: 22, saturation: -14, temperature: -12, tint: 8, vignette: 38, exposure: -4 } },
  { id: 'warm-gold', name: 'Warm Gold', values: { brightness: 8, contrast: 10, saturation: 18, temperature: 36, sepia: 14, vignette: 18 } },
  { id: 'cool-teal', name: 'Cool Teal', values: { contrast: 14, saturation: 8, temperature: -32, tint: -10, exposure: 4 } },
  { id: 'noir', name: 'Noir B&W', values: { grayscale: 100, contrast: 38, brightness: -4, vignette: 42, grain: 22 } },
  { id: 'matte', name: 'Fade Matte', values: { brightness: 12, contrast: -20, saturation: -18, temperature: 10, grain: 14 } },
  { id: 'vintage', name: 'Vintage 70s', values: { sepia: 42, contrast: -6, saturation: -12, temperature: 22, vignette: 30, grain: 26 } },
  { id: 'cyber', name: 'Neon Cool', values: { contrast: 28, saturation: 42, hue: -18, tint: 24, sharpness: 18 } },
  { id: 'hdr', name: 'Crisp HDR', values: { exposure: 4, contrast: 28, saturation: 16, sharpness: 44, vignette: 16 } },
  { id: 'sepia', name: 'Classic Sepia', values: { sepia: 85, contrast: 10, vignette: 24 } },
  { id: 'dream', name: 'Soft Dream', values: { brightness: 14, contrast: -14, saturation: 10, blur: 1.5, temperature: 12 } },
  { id: 'dramatic', name: 'Dramatic', values: { exposure: -10, contrast: 42, saturation: -20, sharpness: 24, vignette: 52 } },
  { id: 'emerald', name: 'Emerald', values: { hue: 14, temperature: -16, tint: -22, contrast: 16, saturation: 14 } },
];

export const CREATIVE_EFFECTS = [
  { id: 'auto-enhance', name: 'Auto Enhance', desc: 'Balances contrast, color, and crispness' },
  { id: 'pixelate', name: 'Pixelate', desc: 'Creates a bold retro mosaic look' },
  { id: 'posterize', name: 'Posterize', desc: 'Reduces tones into crisp color bands' },
  { id: 'threshold', name: 'Threshold', desc: 'High-contrast graphic black & white' },
  { id: 'emboss', name: 'Emboss', desc: 'Sculpted raised relief texture' },
  { id: 'solarize', name: 'Solarize', desc: 'Reverses tones above mid-brightness' },
];

export function presetToAdjustments(presetId) {
  const preset = FILTER_PRESETS.find((p) => p.id === presetId) || FILTER_PRESETS[0];
  return {
    ...createDefaultAdjustments(),
    ...preset.values,
    preset: preset.id,
  };
}

export function buildCssFilter(adj) {
  if (!adj) return 'none';
  const parts = [];
  if (adj.brightness) parts.push(`brightness(${Math.max(0.05, 1 + adj.brightness / 100).toFixed(3)})`);
  if (adj.contrast) parts.push(`contrast(${Math.max(0.05, 1 + adj.contrast / 100).toFixed(3)})`);
  if (adj.saturation) parts.push(`saturate(${Math.max(0, 1 + adj.saturation / 100).toFixed(3)})`);
  if (adj.hue) parts.push(`hue-rotate(${adj.hue}deg)`);
  if (adj.sepia) parts.push(`sepia(${(adj.sepia / 100).toFixed(3)})`);
  if (adj.grayscale) parts.push(`grayscale(${(adj.grayscale / 100).toFixed(3)})`);
  if (adj.invert) parts.push(`invert(${(adj.invert / 100).toFixed(3)})`);
  if (adj.blur) parts.push(`blur(${adj.blur}px)`);
  return parts.length ? parts.join(' ') : 'none';
}

export function hasCustomPixelEffects(adj) {
  if (!adj) return false;
  return Boolean(adj.exposure || adj.temperature || adj.tint || adj.sharpness || adj.vignette || adj.grain);
}

export function hasAnyAdjustment(adj) {
  if (!adj) return false;
  return ADJUSTMENT_CONTROLS.some((c) => Number(adj[c.key]) !== 0);
}

function clamp(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

export function applyPixelAdjustments(ctx, width, height, adj) {
  if (!hasCustomPixelEffects(adj)) return;
  const img = ctx.getImageData(0, 0, width, height);
  const data = img.data;

  const hasTone = adj.exposure || adj.temperature || adj.tint || adj.grain;
  const expMul = adj.exposure ? Math.pow(2, adj.exposure / 65) : 1;
  const tempShift = (adj.temperature || 0) * 0.42;
  const tintShift = (adj.tint || 0) * 0.35;
  const grainAmp = (adj.grain || 0) * 0.55;

  if (hasTone) {
    // Deterministic fast pseudo-random grain based on pixel index
    let seed = 1337;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      let r = data[i] * expMul + tempShift + tintShift * 0.25;
      let g = data[i + 1] * expMul - tintShift * 0.5;
      let b = data[i + 2] * expMul - tempShift + tintShift * 0.4;
      if (grainAmp > 0) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = ((seed >>> 24) / 255 - 0.5) * 2 * grainAmp;
        r += n;
        g += n;
        b += n;
      }
      data[i] = clamp(r);
      data[i + 1] = clamp(g);
      data[i + 2] = clamp(b);
    }
  }

  if (adj.sharpness > 0 && width > 2 && height > 2) {
    const amount = (adj.sharpness / 100) * 1.15;
    const src = new Uint8ClampedArray(data);
    const w4 = width * 4;
    for (let y = 1; y < height - 1; y++) {
      const row = y * w4;
      for (let x = 1; x < width - 1; x++) {
        const i = row + x * 4;
        if (src[i + 3] === 0) continue;
        for (let c = 0; c < 3; c++) {
          const center = src[i + c];
          const blur = (src[i - 4 + c] + src[i + 4 + c] + src[i - w4 + c] + src[i + w4 + c]) * 0.25;
          data[i + c] = clamp(center + (center - blur) * amount);
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);

  if (adj.vignette > 0) {
    const cx = width / 2;
    const cy = height / 2;
    const inner = Math.min(width, height) * 0.28;
    const outer = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.88, (adj.vignette / 100) * 0.82).toFixed(3)})`);
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}

export function applyCreativeEffectToCanvas(canvas, effectId) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');

  if (effectId === 'auto-enhance') {
    const img = ctx.getImageData(0, 0, w, h);
    const d = img.data;
    let minL = 255;
    let maxL = 0;
    const hist = new Uint32Array(256);
    let count = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      hist[lum]++;
      count++;
    }
    if (count > 0) {
      const lowCut = count * 0.015;
      const highCut = count * 0.985;
      let acc = 0;
      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= lowCut) {
          minL = v;
          break;
        }
      }
      acc = 0;
      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= highCut) {
          maxL = v;
          break;
        }
      }
    }
    const span = Math.max(30, maxL - minL);
    const scale = 255 / span;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      let r = clamp((d[i] - minL) * scale);
      let g = clamp((d[i + 1] - minL) * scale);
      let b = clamp((d[i + 2] - minL) * scale);
      // Gentle vibrance boost
      const avg = (r + g + b) / 3;
      const sat = 1.12;
      d[i] = clamp(avg + (r - avg) * sat);
      d[i + 1] = clamp(avg + (g - avg) * sat);
      d[i + 2] = clamp(avg + (b - avg) * sat);
    }
    ctx.putImageData(img, 0, 0);
    return;
  }

  if (effectId === 'pixelate') {
    const block = Math.max(4, Math.round(Math.min(w, h) / 48));
    const sw = Math.max(1, Math.round(w / block));
    const sh = Math.max(1, Math.round(h / block));
    const tmp = document.createElement('canvas');
    tmp.width = sw;
    tmp.height = sh;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(canvas, 0, 0, sw, sh);
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tmp, 0, 0, w, h);
    ctx.restore();
    return;
  }

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  if (effectId === 'posterize') {
    const levels = 5;
    const step = 255 / (levels - 1);
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      d[i] = Math.round(Math.round(d[i] / step) * step);
      d[i + 1] = Math.round(Math.round(d[i + 1] / step) * step);
      d[i + 2] = Math.round(Math.round(d[i + 2] / step) * step);
    }
  } else if (effectId === 'threshold') {
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const v = lum >= 128 ? 255 : 0;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
    }
  } else if (effectId === 'solarize') {
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      if (d[i] > 128) d[i] = 255 - d[i];
      if (d[i + 1] > 128) d[i + 1] = 255 - d[i + 1];
      if (d[i + 2] > 128) d[i + 2] = 255 - d[i + 2];
    }
  } else if (effectId === 'emboss') {
    const src = new Uint8ClampedArray(d);
    const w4 = w * 4;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w4 + x * 4;
        if (src[i + 3] === 0) continue;
        for (let c = 0; c < 3; c++) {
          const val = -2 * src[i - w4 - 4 + c] - src[i - w4 + c] - src[i - 4 + c] + src[i + c] + src[i + 4 + c] + src[i + w4 + c] + 2 * src[i + w4 + 4 + c] + 128;
          d[i + c] = clamp(val);
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
}
