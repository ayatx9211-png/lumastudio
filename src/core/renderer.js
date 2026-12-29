import { BG_GRADIENTS } from './state.js';
import {
  buildCssFilter,
  hasCustomPixelEffects,
  applyPixelAdjustments,
  presetToAdjustments,
} from './filters.js';

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawPolygonPath(ctx, cx, cy, rx, ry, sides, startAngle = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = startAngle + (i * Math.PI * 2) / sides;
    const px = cx + Math.cos(a) * rx;
    const py = cy + Math.sin(a) * ry;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawShapeOnContext(ctx, layer, x = 0, y = 0, w = layer.width, h = layer.height) {
  const sw = layer.strokeWidth || 0;
  const pad = sw / 2;
  const sx = x + pad;
  const sy = y + pad;
  const iw = Math.max(1, w - sw);
  const ih = Math.max(1, h - sw);
  const cx = sx + iw / 2;
  const cy = sy + ih / 2;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (layer.shapeKind) {
    case 'rect':
      ctx.beginPath();
      ctx.rect(sx, sy, iw, ih);
      break;
    case 'rounded':
      drawRoundedRectPath(ctx, sx, sy, iw, ih, layer.cornerRadius ?? 20);
      break;
    case 'circle':
      ctx.beginPath();
      ctx.ellipse(cx, cy, iw / 2, ih / 2, 0, 0, Math.PI * 2);
      break;
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(cx, sy);
      ctx.lineTo(sx + iw, sy + ih);
      ctx.lineTo(sx, sy + ih);
      ctx.closePath();
      break;
    case 'star': {
      const spikes = 5;
      const outerRx = iw / 2;
      const outerRy = ih / 2;
      const innerRx = outerRx * 0.44;
      const innerRy = outerRy * 0.44;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / spikes;
        const rx = i % 2 === 0 ? outerRx : innerRx;
        const ry = i % 2 === 0 ? outerRy : innerRy;
        const px = cx + Math.cos(a) * rx;
        const py = cy + Math.sin(a) * ry;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case 'pentagon':
      drawPolygonPath(ctx, cx, cy, iw / 2, ih / 2, 5);
      break;
    case 'hexagon':
      drawPolygonPath(ctx, cx, cy, iw / 2, ih / 2, 6, 0);
      break;
    case 'arrow':
      ctx.beginPath();
      ctx.moveTo(sx, sy + ih * 0.3);
      ctx.lineTo(sx + iw * 0.56, sy + ih * 0.3);
      ctx.lineTo(sx + iw * 0.56, sy);
      ctx.lineTo(sx + iw, cy);
      ctx.lineTo(sx + iw * 0.56, sy + ih);
      ctx.lineTo(sx + iw * 0.56, sy + ih * 0.7);
      ctx.lineTo(sx, sy + ih * 0.7);
      ctx.closePath();
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(cx, sy + ih * 0.92);
      ctx.bezierCurveTo(sx + iw * 0.05, sy + ih * 0.62, sx, sy + ih * 0.25, sx + iw * 0.26, sy + ih * 0.14);
      ctx.bezierCurveTo(sx + iw * 0.42, sy + ih * 0.07, cx, sy + ih * 0.22, cx, sy + ih * 0.32);
      ctx.bezierCurveTo(cx, sy + ih * 0.22, sx + iw * 0.58, sy + ih * 0.07, sx + iw * 0.74, sy + ih * 0.14);
      ctx.bezierCurveTo(sx + iw, sy + ih * 0.25, sx + iw * 0.95, sy + ih * 0.62, cx, sy + ih * 0.92);
      ctx.closePath();
      break;
    case 'line':
      ctx.beginPath();
      ctx.moveTo(sx, cy);
      ctx.lineTo(sx + iw, cy);
      ctx.strokeStyle = layer.strokeWidth > 0 ? layer.stroke : layer.fill;
      ctx.lineWidth = Math.max(4, layer.strokeWidth || 8);
      ctx.stroke();
      ctx.restore();
      return;
    default:
      drawRoundedRectPath(ctx, sx, sy, iw, ih, 16);
  }

  if (layer.fillEnabled !== false && layer.fill) {
    ctx.fillStyle = layer.fill;
    ctx.fill();
  }
  if (sw > 0 && layer.stroke) {
    ctx.strokeStyle = layer.stroke;
    ctx.lineWidth = sw;
    ctx.stroke();
  }
  ctx.restore();
}

export function measureTextLayer(layer) {
  const probe = document.createElement('canvas');
  const ctx = probe.getContext('2d');
  const fontSize = Math.max(8, Number(layer.fontSize) || 48);
  const weight = layer.bold ? '700' : '400';
  const style = layer.italic ? 'italic' : 'normal';
  ctx.font = `${style} ${weight} ${fontSize}px ${layer.fontFamily || 'Inter, sans-serif'}`;
  const lines = String(layer.text || ' ').split('\n');
  const letterSpacing = Number(layer.letterSpacing) || 0;
  let maxW = 60;

  for (const line of lines) {
    const base = ctx.measureText(line || ' ').width;
    const extra = Math.max(0, (line.length - 1) * letterSpacing);
    if (base + extra > maxW) maxW = base + extra;
  }
  const strokePad = (Number(layer.strokeWidth) || 0) * 2;
  const shadowPad = layer.shadowEnabled ? Math.max(12, (Number(layer.shadowBlur) || 0) + Math.abs(Number(layer.shadowOffsetY) || 0)) : 0;
  const lineH = fontSize * (Number(layer.lineHeight) || 1.15);
  const padX = Math.max(16, strokePad + shadowPad + 8);
  const padY = Math.max(12, strokePad + shadowPad + 6);
  return {
    width: Math.ceil(maxW + padX * 2),
    height: Math.ceil(lines.length * lineH + padY * 2),
    padX,
    padY,
    lineH,
    lines,
  };
}

function drawTextWithSpacing(ctx, line, x, y, spacing, align, mode) {
  if (!spacing) {
    if (mode === 'stroke') ctx.strokeText(line, x, y);
    else ctx.fillText(line, x, y);
    return;
  }
  const chars = [...line];
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * spacing;
  let cursor = x;
  if (align === 'center') cursor = x - total / 2;
  else if (align === 'right') cursor = x - total;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    if (mode === 'stroke') ctx.strokeText(chars[i], cursor, y);
    else ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + spacing;
  }
  ctx.textAlign = prevAlign;
}

export function drawTextOnCanvas(layer, targetCanvas) {
  const m = measureTextLayer(layer);
  targetCanvas.width = m.width;
  targetCanvas.height = m.height;
  const ctx = targetCanvas.getContext('2d');
  const fontSize = Math.max(8, Number(layer.fontSize) || 48);
  const weight = layer.bold ? '700' : '400';
  const style = layer.italic ? 'italic' : 'normal';
  ctx.font = `${style} ${weight} ${fontSize}px ${layer.fontFamily || 'Inter, sans-serif'}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = layer.align || 'center';

  const anchorX =
    layer.align === 'left'
      ? m.padX
      : layer.align === 'right'
        ? m.width - m.padX
        : m.width / 2;

  if (layer.shadowEnabled) {
    ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = Number(layer.shadowBlur) || 12;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Number(layer.shadowOffsetY) || 4;
  }

  for (let i = 0; i < m.lines.length; i++) {
    const line = m.lines[i];
    const lineY = m.padY + m.lineH * (i + 0.5);
    if (layer.strokeWidth > 0) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = layer.strokeWidth * 2;
      ctx.strokeStyle = layer.strokeColor || '#000000';
      drawTextWithSpacing(ctx, line, anchorX, lineY, Number(layer.letterSpacing) || 0, layer.align || 'center', 'stroke');
    }
    ctx.fillStyle = layer.color || '#ffffff';
    drawTextWithSpacing(ctx, line, anchorX, lineY, Number(layer.letterSpacing) || 0, layer.align || 'center', 'fill');

    if (layer.underline && line.trim()) {
      ctx.save();
      ctx.shadowColor = 'transparent';
      const lw = ctx.measureText(line).width + Math.max(0, (line.length - 1) * (Number(layer.letterSpacing) || 0));
      const ux =
        layer.align === 'left' ? anchorX : layer.align === 'right' ? anchorX - lw : anchorX - lw / 2;
      ctx.fillRect(ux, lineY + fontSize * 0.44, lw, Math.max(2, fontSize * 0.06));
      ctx.restore();
    }
  }
}

export function getLayerSourceCanvas(layer, useOriginal = false) {
  if (useOriginal && layer.originalCanvas) {
    return layer.originalCanvas;
  }
  if (layer.type === 'text') {
    const c = document.createElement('canvas');
    drawTextOnCanvas(layer, c);
    return c;
  }
  if (layer.type === 'shape') {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(layer.width));
    c.height = Math.max(1, Math.round(layer.height));
    const ctx = c.getContext('2d');
    drawShapeOnContext(ctx, layer, 0, 0, c.width, c.height);
    return c;
  }
  return layer.canvas;
}

export function getRenderedLayerCanvas(layer, compareOriginal = false) {
  if (compareOriginal) {
    return getLayerSourceCanvas(layer, true);
  }
  const adj = layer.adjustments;
  const cssFilter = buildCssFilter(adj);
  const needsPixel = hasCustomPixelEffects(adj);

  if (cssFilter === 'none' && !needsPixel && layer.type !== 'text' && layer.type !== 'shape') {
    return layer.canvas;
  }

  const key =
    layer.type === 'text'
      ? `t|${layer.text}|${layer.fontFamily}|${layer.fontSize}|${layer.color}|${layer.bold}|${layer.italic}|${layer.underline}|${layer.align}|${layer.letterSpacing}|${layer.lineHeight}|${layer.strokeColor}|${layer.strokeWidth}|${layer.shadowEnabled}|${layer.shadowBlur}|${layer.shadowOffsetY}|${cssFilter}|${JSON.stringify(adj)}`
      : layer.type === 'shape'
        ? `s|${layer.shapeKind}|${Math.round(layer.width)}x${Math.round(layer.height)}|${layer.fill}|${layer.fillEnabled}|${layer.stroke}|${layer.strokeWidth}|${layer.cornerRadius}|${cssFilter}|${JSON.stringify(adj)}`
        : `r|${layer.canvasVersion}|${cssFilter}|${JSON.stringify(adj)}`;

  if (layer._filteredCanvas && layer._filterKey === key) {
    return layer._filteredCanvas;
  }

  const src = getLayerSourceCanvas(layer, false);
  if (!src) return null;

  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (cssFilter !== 'none') ctx.filter = cssFilter;
  ctx.drawImage(src, 0, 0);
  ctx.filter = 'none';

  if (needsPixel) {
    applyPixelAdjustments(ctx, out.width, out.height, adj);
  }

  layer._filteredCanvas = out;
  layer._filterKey = key;
  return out;
}

export function renderBackground(ctx, width, height, background) {
  if (!background || background.mode === 'transparent') return;

  if (background.mode === 'solid') {
    ctx.fillStyle = background.color || '#131722';
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (background.mode === 'gradient') {
    const preset = BG_GRADIENTS.find((g) => g.id === background.gradientId) || BG_GRADIENTS[0];
    const rad = ((preset.angle ?? 135) * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const half = Math.max(width, height) * 0.72;
    const cx = width / 2;
    const cy = height / 2;
    const grad = ctx.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half);
    grad.addColorStop(0, preset.colors[0]);
    grad.addColorStop(1, preset.colors[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (background.mode === 'image' && background.imageCanvas) {
    const img = background.imageCanvas;
    const scale = Math.max(width / img.width, height / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (width - dw) / 2, (height - dh) / 2, dw, dh);
  }
}

export function compositeDocument(ctx, doc, options = {}) {
  const {
    includeBackground = true,
    compareOriginal = false,
    matteColor = null,
    scale = 1,
  } = options;

  const w = Math.max(1, Math.round(doc.width * scale));
  const h = Math.max(1, Math.round(doc.height * scale));
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  if (matteColor) {
    ctx.fillStyle = matteColor;
    ctx.fillRect(0, 0, w, h);
  }

  if (scale !== 1) ctx.scale(scale, scale);

  if (includeBackground) {
    renderBackground(ctx, doc.width, doc.height, doc.background);
  }

  for (const layer of doc.layers) {
    if (!layer.visible) continue;
    const src = getRenderedLayerCanvas(layer, compareOriginal);
    if (!src) continue;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity ?? 1));
    ctx.globalCompositeOperation = layer.blendMode || 'source-over';

    const cx = layer.x + layer.width / 2;
    const cy = layer.y + layer.height / 2;
    ctx.translate(cx, cy);
    if (layer.rotation) ctx.rotate((layer.rotation * Math.PI) / 180);
    ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
    ctx.drawImage(src, -layer.width / 2, -layer.height / 2, layer.width, layer.height);
    ctx.restore();
  }

  ctx.restore();
}

export function renderLayerThumbnail(layer, maxSize = 48) {
  const c = document.createElement('canvas');
  c.width = maxSize;
  c.height = maxSize;
  const ctx = c.getContext('2d');
  const src = getRenderedLayerCanvas(layer, false);
  if (!src) return c;
  const scale = Math.min(maxSize / src.width, maxSize / src.height);
  const dw = Math.max(1, src.width * scale);
  const dh = Math.max(1, src.height * scale);
  ctx.drawImage(src, (maxSize - dw) / 2, (maxSize - dh) / 2, dw, dh);
  return c;
}

export function renderFilterPresetPreview(layer, presetId, w = 88, h = 60) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const src = getLayerSourceCanvas(layer, false);
  if (!src) {
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, 0, w, h);
    return c;
  }
  const adj = presetToAdjustments(presetId);
  const filter = buildCssFilter(adj);
  const scale = Math.max(w / src.width, h / src.height);
  const dw = src.width * scale;
  const dh = src.height * scale;
  if (filter !== 'none') ctx.filter = filter;
  ctx.drawImage(src, (w - dw) / 2, (h - dh) / 2, dw, dh);
  ctx.filter = 'none';
  if (hasCustomPixelEffects(adj)) {
    applyPixelAdjustments(ctx, w, h, adj);
  }
  return c;
}
