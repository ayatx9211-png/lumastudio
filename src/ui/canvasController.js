import { compositeDocument, measureTextLayer } from '../core/renderer.js';
import { removeColorAtPoint, stampRestoreBrush } from '../core/bgRemoval.js';
import { createBlankLayer, cloneCanvas } from '../core/state.js';

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const to = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

function floodFillCanvas(canvas, sx, sy, fillHex, tolerance = 32) {
  const w = canvas.width;
  const h = canvas.height;
  const x0 = Math.max(0, Math.min(w - 1, Math.round(sx)));
  const y0 = Math.max(0, Math.min(h - 1, Math.round(sy)));
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const [fr, fg, fb] = hexToRgb(fillHex);

  const seed = (y0 * w + x0) * 4;
  const sr = d[seed];
  const sg = d[seed + 1];
  const sb = d[seed + 2];
  const sa = d[seed + 3];

  if (Math.abs(sr - fr) < 2 && Math.abs(sg - fg) < 2 && Math.abs(sb - fb) < 2 && sa === 255) {
    return;
  }

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const start = y0 * w + x0;
  visited[start] = 1;
  queue[tail++] = start;
  const tolSq = tolerance * tolerance * 3;

  while (head < tail) {
    const idx = queue[head++];
    const p = idx * 4;
    const dr = d[p] - sr;
    const dg = d[p + 1] - sg;
    const db = d[p + 2] - sb;
    const da = d[p + 3] - sa;
    if (dr * dr + dg * dg + db * db + da * da <= tolSq) {
      d[p] = fr;
      d[p + 1] = fg;
      d[p + 2] = fb;
      d[p + 3] = 255;
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0 && !visited[idx - 1]) { visited[idx - 1] = 1; queue[tail++] = idx - 1; }
      if (x < w - 1 && !visited[idx + 1]) { visited[idx + 1] = 1; queue[tail++] = idx + 1; }
      if (y > 0 && !visited[idx - w]) { visited[idx - w] = 1; queue[tail++] = idx - w; }
      if (y < h - 1 && !visited[idx + w]) { visited[idx + w] = 1; queue[tail++] = idx + w; }
    }
  }
  ctx.putImageData(img, 0, 0);
}

export class CanvasController {
  constructor(state, elements, callbacks) {
    this.state = state;
    this.stage = elements.stage;
    this.viewport = elements.viewport;
    this.wrapper = elements.wrapper;
    this.canvas = elements.canvas;
    this.overlay = elements.overlay;
    this.transformEl = elements.transformOverlay;
    this.cropEl = elements.cropOverlay;
    this.inlineTextEl = elements.inlineTextEditor;
    this.cb = callbacks;

    this.ctx = this.canvas.getContext('2d');
    this.octx = this.overlay.getContext('2d');
    this.spaceDown = false;
    this.interaction = null;
    this.activePointers = new Map();
    this.pinchStart = null;
    this.editingTextLayerId = null;

    this.bindEvents();
  }

  getActiveLayer() {
    return this.state.doc.layers.find((l) => l.id === this.state.doc.activeLayerId) || null;
  }

  clientToDoc(clientX, clientY) {
    const rect = this.wrapper.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * this.state.doc.width;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * this.state.doc.height;
    return { x, y };
  }

  docToLocal(layer, dx, dy) {
    const cx = layer.x + layer.width / 2;
    const cy = layer.y + layer.height / 2;
    const vx = dx - cx;
    const vy = dy - cy;
    const rad = (-(layer.rotation || 0) * Math.PI) / 180;
    const rx = vx * Math.cos(rad) - vy * Math.sin(rad);
    const ry = vx * Math.sin(rad) + vy * Math.cos(rad);
    const sx = layer.flipX ? -rx : rx;
    const sy = layer.flipY ? -ry : ry;
    return {
      lx: sx + layer.width / 2,
      ly: sy + layer.height / 2,
    };
  }

  hitTestLayer(docX, docY) {
    const layers = this.state.doc.layers;
    for (let i = layers.length - 1; i >= 0; i--) {
      const layer = layers[i];
      if (!layer.visible || layer.locked) continue;
      const { lx, ly } = this.docToLocal(layer, docX, docY);
      if (lx >= 0 && lx <= layer.width && ly >= 0 && ly <= layer.height) {
        if (layer.canvas && (layer.type === 'image' || layer.type === 'sticker' || layer.type === 'raster')) {
          const px = Math.floor((lx / layer.width) * layer.canvas.width);
          const py = Math.floor((ly / layer.height) * layer.canvas.height);
          if (px >= 0 && py >= 0 && px < layer.canvas.width && py < layer.canvas.height) {
            const alpha = layer.canvas.getContext('2d').getImageData(px, py, 1, 1).data[3];
            if (alpha > 12) return layer;
          }
        } else {
          return layer;
        }
      }
    }
    return null;
  }

  fitToViewport() {
    const rect = this.stage.getBoundingClientRect();
    const pad = window.innerWidth <= 768 ? 20 : 48;
    const availW = Math.max(120, rect.width - pad * 2);
    const availH = Math.max(120, rect.height - pad * 2);
    const scale = Math.min(availW / this.state.doc.width, availH / this.state.doc.height, 2);
    this.state.ui.zoom = Math.max(0.08, Math.min(4, scale));
    this.state.ui.panX = 0;
    this.state.ui.panY = 0;
    this.updateWrapperTransform();
    this.renderOverlays();
  }

  updateWrapperTransform() {
    const { width, height } = this.state.doc;
    const { zoom, panX, panY } = this.state.ui;
    this.wrapper.style.width = `${width}px`;
    this.wrapper.style.height = `${height}px`;
    this.wrapper.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
  }

  render() {
    const { width, height } = this.state.doc;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.overlay.width = width;
      this.overlay.height = height;
    }
    this.updateWrapperTransform();
    compositeDocument(this.ctx, this.state.doc, {
      includeBackground: true,
      compareOriginal: this.state.ui.compareOriginal,
    });
    this.renderOverlays();
  }

  renderOverlays() {
    this.octx.clearRect(0, 0, this.overlay.width, this.overlay.height);
    this.renderTransformOverlay();
    this.renderCropOverlay();
    this.updateCursor();
  }

  updateCursor() {
    if (this.spaceDown || this.state.ui.tool === 'hand') {
      this.stage.style.cursor = this.interaction?.kind === 'pan' ? 'grabbing' : 'grab';
    } else if (this.state.ui.tool === 'zoom') {
      this.stage.style.cursor = 'zoom-in';
    } else if (this.state.ui.tool === 'text') {
      this.stage.style.cursor = 'text';
    } else if (
      ['brush', 'eraser', 'wand', 'eyedropper', 'fill', 'crop'].includes(this.state.ui.tool)
    ) {
      this.stage.style.cursor = 'crosshair';
    } else {
      this.stage.style.cursor = 'default';
    }
  }

  renderTransformOverlay() {
    const layer = this.getActiveLayer();
    const show =
      this.state.doc.hasContent &&
      this.state.ui.tool === 'move' &&
      layer &&
      layer.visible &&
      !layer.locked &&
      !this.state.ui.compareOriginal &&
      this.editingTextLayerId !== layer.id;

    if (!show) {
      this.transformEl.innerHTML = '';
      return;
    }

    const inv = 1 / Math.max(0.1, this.state.ui.zoom);
    const handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
    this.transformEl.innerHTML = `
      <div class="transform-box" style="left:${layer.x}px;top:${layer.y}px;width:${layer.width}px;height:${layer.height}px;border-width:${Math.max(1, 1.5 * inv)}px;transform:rotate(${layer.rotation || 0}deg);">
        <div class="t-rot-stem" style="top:${-26 * inv}px;height:${26 * inv}px;width:${Math.max(1, 1.5 * inv)}px;"></div>
        <div class="t-handle rot" data-handle="rot" style="top:${-26 * inv}px;transform:translate(-50%,-50%) scale(${inv});"></div>
        ${handles
          .map(
            (h) =>
              `<div class="t-handle ${h}" data-handle="${h}" style="transform:translate(-50%,-50%) scale(${inv});"></div>`
          )
          .join('')}
      </div>
    `;
  }

  renderCropOverlay() {
    if (this.state.ui.tool !== 'crop' || !this.state.ui.cropRect) {
      this.cropEl.classList.add('hidden');
      this.cropEl.innerHTML = '';
      return;
    }
    const r = this.state.ui.cropRect;
    const inv = 1 / Math.max(0.1, this.state.ui.zoom);
    this.cropEl.classList.remove('hidden');
    this.cropEl.innerHTML = `
      <div class="crop-rect" data-crop-move="1" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;">
        ${['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
          .map(
            (h) =>
              `<div class="crop-handle ${h}" data-crop-handle="${h}" style="transform:translate(-50%,-50%) scale(${inv});"></div>`
          )
          .join('')}
        <div class="crop-badge" style="transform:translateX(-50%) scale(${Math.min(1.8, inv)});">${Math.round(r.w)} × ${Math.round(r.h)}</div>
      </div>
    `;
  }

  ensureCropRect() {
    if (!this.state.ui.cropRect) {
      const w = this.state.doc.width;
      const h = this.state.doc.height;
      const padX = Math.round(w * 0.08);
      const padY = Math.round(h * 0.08);
      this.state.ui.cropRect = {
        x: padX,
        y: padY,
        w: Math.max(40, w - padX * 2),
        h: Math.max(40, h - padY * 2),
      };
    }
    this.applyCropAspect(this.state.ui.cropAspect);
    this.renderCropOverlay();
  }

  applyCropAspect(aspect) {
    this.state.ui.cropAspect = aspect;
    const r = this.state.ui.cropRect;
    if (!r || aspect === 'free') {
      this.renderCropOverlay();
      return;
    }
    const [aw, ah] = aspect.split(':').map(Number);
    const ratio = aw / ah;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    let nw = r.w;
    let nh = nw / ratio;
    if (nh > this.state.doc.height) {
      nh = this.state.doc.height * 0.88;
      nw = nh * ratio;
    }
    if (nw > this.state.doc.width) {
      nw = this.state.doc.width * 0.88;
      nh = nw / ratio;
    }
    r.w = Math.max(20, nw);
    r.h = Math.max(20, nh);
    r.x = Math.max(0, Math.min(this.state.doc.width - r.w, cx - r.w / 2));
    r.y = Math.max(0, Math.min(this.state.doc.height - r.h, cy - r.h / 2));
    this.renderCropOverlay();
  }

  startInlineTextEdit(layer) {
    if (!layer || layer.type !== 'text') return;
    this.editingTextLayerId = layer.id;
    const ed = this.inlineTextEl;
    ed.value = layer.text || '';
    ed.style.left = `${layer.x}px`;
    ed.style.top = `${layer.y}px`;
    ed.style.width = `${Math.max(180, layer.width)}px`;
    ed.style.height = `${Math.max(60, layer.height)}px`;
    ed.style.fontFamily = layer.fontFamily;
    ed.style.fontSize = `${layer.fontSize}px`;
    ed.style.fontWeight = layer.bold ? '700' : '400';
    ed.style.fontStyle = layer.italic ? 'italic' : 'normal';
    ed.style.textAlign = layer.align || 'center';
    ed.style.lineHeight = String(layer.lineHeight || 1.15);
    ed.style.color = layer.color || '#ffffff';
    ed.style.transform = `rotate(${layer.rotation || 0}deg)`;
    ed.classList.remove('hidden');
    this.renderOverlays();
    setTimeout(() => {
      ed.focus();
      ed.select();
    }, 10);
  }

  commitInlineTextEdit() {
    if (!this.editingTextLayerId) return;
    const layer = this.state.doc.layers.find((l) => l.id === this.editingTextLayerId);
    const nextText = this.inlineTextEl.value;
    this.editingTextLayerId = null;
    this.inlineTextEl.classList.add('hidden');
    if (layer) {
      const changed = layer.text !== nextText;
      layer.text = nextText.length ? nextText : 'Text';
      layer.name = layer.text.split('\n')[0].slice(0, 22) || 'Text Layer';
      const cx = layer.x + layer.width / 2;
      const cy = layer.y + layer.height / 2;
      const m = measureTextLayer(layer);
      layer.width = m.width;
      layer.height = m.height;
      layer.x = cx - layer.width / 2;
      layer.y = cy - layer.height / 2;
      layer.canvasVersion = (layer.canvasVersion || 1) + 1;
      this.render();
      if (changed) this.cb.onCommitHistory('Edit text');
      this.cb.onLayerMutated();
    }
  }

  drawStrokeSegment(layer, p0, p1, mode) {
    if (!layer.canvas) return;
    const opts = this.state.toolOptions;
    const scaleX = layer.canvas.width / Math.max(1, layer.width);
    const scaleY = layer.canvas.height / Math.max(1, layer.height);
    const size = mode === 'erase' ? opts.eraserSize : opts.brushSize;
    const radius = Math.max(1, (size / 2) * ((scaleX + scaleY) / 2));
    const hardness = mode === 'erase' ? opts.eraserHardness : opts.brushHardness;
    const opacity = mode === 'erase' ? 1 : opts.brushOpacity;

    const dx = (p1.lx - p0.lx) * scaleX;
    const dy = (p1.ly - p0.ly) * scaleY;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / Math.max(1, radius * 0.25)));
    const ctx = layer.canvas.getContext('2d');

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = p0.lx * scaleX + dx * t;
      const y = p0.ly * scaleY + dy * t;
      if (mode === 'restore') {
        stampRestoreBrush(layer.canvas, layer.originalCanvas, x, y, radius, hardness, 1);
      } else {
        ctx.save();
        if (mode === 'erase') {
          ctx.globalCompositeOperation = 'destination-out';
        }
        const [r, g, b] = mode === 'erase' ? [0, 0, 0] : hexToRgb(opts.fgColor);
        const grad = ctx.createRadialGradient(x, y, radius * Math.max(0.01, hardness * 0.9), x, y, radius);
        grad.addColorStop(0, `rgba(${r},${g},${b},${opacity})`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    layer.canvasVersion = (layer.canvasVersion || 1) + 1;
  }

  bindEvents() {
    this.inlineTextEl.addEventListener('blur', () => this.commitInlineTextEdit());
    this.inlineTextEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        this.commitInlineTextEdit();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        this.commitInlineTextEdit();
      }
    });

    this.stage.addEventListener('dblclick', (e) => {
      if (!this.state.doc.hasContent) return;
      const pt = this.clientToDoc(e.clientX, e.clientY);
      const hit = this.hitTestLayer(pt.x, pt.y);
      if (hit && hit.type === 'text') {
        this.state.doc.activeLayerId = hit.id;
        this.startInlineTextEdit(hit);
      }
    });

    this.stage.addEventListener(
      'wheel',
      (e) => {
        if (!this.state.doc.hasContent) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 0.91;
        const oldZoom = this.state.ui.zoom;
        const nextZoom = Math.max(0.08, Math.min(6, oldZoom * factor));
        const rect = this.stage.getBoundingClientRect();
        const mx = e.clientX - rect.left - rect.width / 2 - this.state.ui.panX;
        const my = e.clientY - rect.top - rect.height / 2 - this.state.ui.panY;
        const ratio = nextZoom / oldZoom;
        this.state.ui.panX -= mx * (ratio - 1);
        this.state.ui.panY -= my * (ratio - 1);
        this.state.ui.zoom = nextZoom;
        this.updateWrapperTransform();
        this.renderOverlays();
        this.cb.onZoomChanged();
      },
      { passive: false }
    );

    this.stage.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this.onPointerUp(e));
  }

  onPointerDown(e) {
    if (!this.state.doc.hasContent) return;
    if (e.target === this.inlineTextEl) return;
    if (this.editingTextLayerId) this.commitInlineTextEdit();

    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Pinch-to-zoom for two-finger touch gestures
    if (this.activePointers.size === 2) {
      const [a, b] = [...this.activePointers.values()];
      this.pinchStart = {
        dist: Math.hypot(b.x - a.x, b.y - a.y),
        zoom: this.state.ui.zoom,
        panX: this.state.ui.panX,
        panY: this.state.ui.panY,
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
      };
      this.interaction = { kind: 'pinch' };
      return;
    }

    const tool = this.state.ui.tool;
    const pt = this.clientToDoc(e.clientX, e.clientY);

    // Spacebar or Hand tool or middle mouse -> pan
    if (this.spaceDown || tool === 'hand' || e.button === 1) {
      this.interaction = {
        kind: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        panX: this.state.ui.panX,
        panY: this.state.ui.panY,
      };
      this.updateCursor();
      return;
    }

    if (tool === 'zoom') {
      const factor = e.altKey ? 0.78 : 1.28;
      this.state.ui.zoom = Math.max(0.08, Math.min(6, this.state.ui.zoom * factor));
      this.updateWrapperTransform();
      this.renderOverlays();
      this.cb.onZoomChanged();
      return;
    }

    if (tool === 'crop') {
      const cropHandle = e.target.closest?.('[data-crop-handle]')?.dataset.cropHandle;
      const isMove = e.target.closest?.('[data-crop-move]');
      if ((cropHandle || isMove) && this.state.ui.cropRect) {
        e.preventDefault();
        this.interaction = {
          kind: cropHandle ? 'crop-resize' : 'crop-move',
          handle: cropHandle,
          startPt: pt,
          startRect: { ...this.state.ui.cropRect },
        };
      }
      return;
    }

    if (tool === 'move') {
      const handle = e.target.closest?.('[data-handle]')?.dataset.handle;
      const active = this.getActiveLayer();
      if (handle && active && !active.locked) {
        e.preventDefault();
        const cx = active.x + active.width / 2;
        const cy = active.y + active.height / 2;
        this.interaction = {
          kind: handle === 'rot' ? 'rotate' : 'resize',
          handle,
          layer: active,
          startPt: pt,
          startAngle: Math.atan2(pt.y - cy, pt.x - cx),
          orig: {
            x: active.x,
            y: active.y,
            width: active.width,
            height: active.height,
            rotation: active.rotation || 0,
          },
        };
        return;
      }

      if (this.state.toolOptions.autoSelect) {
        const hit = this.hitTestLayer(pt.x, pt.y);
        if (hit && hit.id !== this.state.doc.activeLayerId) {
          this.state.doc.activeLayerId = hit.id;
          this.cb.onSelectionChanged();
        }
      }

      const layer = this.getActiveLayer();
      if (layer && !layer.locked) {
        this.interaction = {
          kind: 'move',
          layer,
          startPt: pt,
          origX: layer.x,
          origY: layer.y,
          moved: false,
        };
      }
      this.renderOverlays();
      return;
    }

    if (tool === 'eyedropper') {
      const px = Math.max(0, Math.min(this.canvas.width - 1, Math.round(pt.x)));
      const py = Math.max(0, Math.min(this.canvas.height - 1, Math.round(pt.y)));
      const data = this.ctx.getImageData(px, py, 1, 1).data;
      const hex = rgbToHex(data[0], data[1], data[2]);
      this.cb.onColorPicked(hex);
      return;
    }

    if (tool === 'text') {
      this.cb.onPlaceTextAt(pt.x, pt.y);
      return;
    }

    if (tool === 'shape') {
      this.cb.onPlaceShapeAt(pt.x, pt.y);
      return;
    }

    if (tool === 'wand') {
      const layer = this.getActiveLayer();
      if (!layer || layer.locked) return;
      if (!layer.canvas) {
        this.cb.onToast('Select an image or raster layer to remove its background.', 'warn');
        return;
      }
      const mode = this.state.toolOptions.wandMode;
      if (mode === 'restore') {
        if (!layer.originalCanvas) {
          this.cb.onToast('No original pixels saved for this layer.', 'warn');
          return;
        }
        // Clone canvas for clean undo snapshot
        layer.canvas = cloneCanvas(layer.canvas);
        const local = this.docToLocal(layer, pt.x, pt.y);
        this.interaction = { kind: 'paint', mode: 'restore', layer, lastLocal: local };
        this.drawStrokeSegment(layer, local, local, 'restore');
        this.render();
      } else {
        const local = this.docToLocal(layer, pt.x, pt.y);
        const px = (local.lx / layer.width) * layer.canvas.width;
        const py = (local.ly / layer.height) * layer.canvas.height;
        if (px < 0 || py < 0 || px >= layer.canvas.width || py >= layer.canvas.height) return;
        layer.canvas = cloneCanvas(layer.canvas);
        const removed = removeColorAtPoint(layer.canvas, px, py, {
          tolerance: this.state.toolOptions.wandTolerance,
          feather: this.state.toolOptions.wandFeather,
          contiguous: this.state.toolOptions.wandContiguous,
          defringe: this.state.toolOptions.wandDefringe,
        });
        layer.canvasVersion = (layer.canvasVersion || 1) + 1;
        this.render();
        this.cb.onCommitHistory('Erase background color');
        this.cb.onLayerMutated();
        if (removed > 0) {
          this.cb.onToast('Background color removed.', 'success');
        }
      }
      return;
    }

    if (tool === 'fill') {
      let layer = this.getActiveLayer();
      if (!layer || !layer.canvas || layer.locked) {
        layer = createBlankLayer(this.state.doc.width, this.state.doc.height, 'Fill Layer');
        this.state.doc.layers.push(layer);
        this.state.doc.activeLayerId = layer.id;
      } else {
        layer.canvas = cloneCanvas(layer.canvas);
      }
      const local = this.docToLocal(layer, pt.x, pt.y);
      const px = (local.lx / layer.width) * layer.canvas.width;
      const py = (local.ly / layer.height) * layer.canvas.height;
      floodFillCanvas(layer.canvas, px, py, this.state.toolOptions.fgColor, this.state.toolOptions.wandTolerance);
      layer.canvasVersion = (layer.canvasVersion || 1) + 1;
      this.render();
      this.cb.onCommitHistory('Fill color');
      this.cb.onLayerMutated();
      return;
    }

    if (tool === 'brush' || tool === 'eraser') {
      let layer = this.getActiveLayer();
      if (tool === 'brush' && (!layer || !layer.canvas || layer.locked)) {
        layer = createBlankLayer(this.state.doc.width, this.state.doc.height, 'Paint Layer');
        this.state.doc.layers.push(layer);
        this.state.doc.activeLayerId = layer.id;
        this.cb.onSelectionChanged();
      }
      if (!layer || !layer.canvas || layer.locked) {
        this.cb.onToast('Select an unlocked image or raster layer.', 'warn');
        return;
      }
      layer.canvas = cloneCanvas(layer.canvas);
      const local = this.docToLocal(layer, pt.x, pt.y);
      this.interaction = {
        kind: 'paint',
        mode: tool === 'eraser' ? 'erase' : 'brush',
        layer,
        lastLocal: local,
      };
      this.drawStrokeSegment(layer, local, local, this.interaction.mode);
      this.render();
    }
  }

  onPointerMove(e) {
    if (this.state.doc.hasContent) {
      const pt = this.clientToDoc(e.clientX, e.clientY);
      const cursorEl = document.getElementById('status-cursor');
      if (cursorEl) {
        if (pt.x >= 0 && pt.y >= 0 && pt.x <= this.state.doc.width && pt.y <= this.state.doc.height) {
          cursorEl.textContent = `${Math.round(pt.x)}, ${Math.round(pt.y)}`;
        } else {
          cursorEl.textContent = '—';
        }
      }
      this.drawBrushCursor(pt);
    }

    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (!this.interaction) return;

    if (this.interaction.kind === 'pinch' && this.activePointers.size === 2 && this.pinchStart) {
      const [a, b] = [...this.activePointers.values()];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      this.state.ui.zoom = Math.max(0.08, Math.min(6, this.pinchStart.zoom * (dist / Math.max(10, this.pinchStart.dist))));
      this.state.ui.panX = this.pinchStart.panX + (midX - this.pinchStart.midX);
      this.state.ui.panY = this.pinchStart.panY + (midY - this.pinchStart.midY);
      this.updateWrapperTransform();
      this.renderOverlays();
      this.cb.onZoomChanged();
      return;
    }

    const it = this.interaction;
    const pt = this.clientToDoc(e.clientX, e.clientY);

    if (it.kind === 'pan') {
      this.state.ui.panX = it.panX + (e.clientX - it.startX);
      this.state.ui.panY = it.panY + (e.clientY - it.startY);
      this.updateWrapperTransform();
      return;
    }

    if (it.kind === 'move') {
      let nx = it.origX + (pt.x - it.startPt.x);
      let ny = it.origY + (pt.y - it.startPt.y);
      // Gentle center snap guides
      const docCx = this.state.doc.width / 2;
      const docCy = this.state.doc.height / 2;
      const snapThreshold = 8 / Math.max(0.25, this.state.ui.zoom);
      let snapX = false;
      let snapY = false;
      if (this.state.ui.showSnapGuides && !e.altKey) {
        if (Math.abs(nx + it.layer.width / 2 - docCx) < snapThreshold) {
          nx = docCx - it.layer.width / 2;
          snapX = true;
        }
        if (Math.abs(ny + it.layer.height / 2 - docCy) < snapThreshold) {
          ny = docCy - it.layer.height / 2;
          snapY = true;
        }
      }
      it.layer.x = nx;
      it.layer.y = ny;
      it.moved = Math.hypot(pt.x - it.startPt.x, pt.y - it.startPt.y) > 1;
      this.render();
      if (snapX || snapY) {
        this.octx.save();
        this.octx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        this.octx.lineWidth = Math.max(1, 1 / this.state.ui.zoom);
        this.octx.setLineDash([6, 4]);
        if (snapX) {
          this.octx.beginPath();
          this.octx.moveTo(docCx, 0);
          this.octx.lineTo(docCx, this.state.doc.height);
          this.octx.stroke();
        }
        if (snapY) {
          this.octx.beginPath();
          this.octx.moveTo(0, docCy);
          this.octx.lineTo(this.state.doc.width, docCy);
          this.octx.stroke();
        }
        this.octx.restore();
      }
      return;
    }

    if (it.kind === 'rotate') {
      const cx = it.orig.x + it.orig.width / 2;
      const cy = it.orig.y + it.orig.height / 2;
      const angle = Math.atan2(pt.y - cy, pt.x - cx);
      let deg = it.orig.rotation + ((angle - it.startAngle) * 180) / Math.PI;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15;
      it.layer.rotation = Math.round(deg * 10) / 10;
      this.render();
      return;
    }

    if (it.kind === 'resize') {
      const h = it.handle;
      const dx = pt.x - it.startPt.x;
      const dy = pt.y - it.startPt.y;
      let { x, y, width, height } = it.orig;
      const ratio = it.orig.width / Math.max(1, it.orig.height);
      const isCorner = h.length === 2;

      if (h.includes('e')) width = Math.max(16, it.orig.width + dx);
      if (h.includes('s')) height = Math.max(16, it.orig.height + dy);
      if (h.includes('w')) {
        const nw = Math.max(16, it.orig.width - dx);
        x = it.orig.x + (it.orig.width - nw);
        width = nw;
      }
      if (h.includes('n')) {
        const nh = Math.max(16, it.orig.height - dy);
        y = it.orig.y + (it.orig.height - nh);
        height = nh;
      }

      if (isCorner && !e.shiftKey) {
        if (Math.abs(dx) >= Math.abs(dy)) {
          const nh = Math.max(16, width / ratio);
          if (h.includes('n')) y = it.orig.y + (it.orig.height - nh);
          height = nh;
        } else {
          const nw = Math.max(16, height * ratio);
          if (h.includes('w')) x = it.orig.x + (it.orig.width - nw);
          width = nw;
        }
      }

      it.layer.x = x;
      it.layer.y = y;
      it.layer.width = width;
      it.layer.height = height;
      this.render();
      return;
    }

    if (it.kind === 'paint') {
      const local = this.docToLocal(it.layer, pt.x, pt.y);
      this.drawStrokeSegment(it.layer, it.lastLocal, local, it.mode);
      it.lastLocal = local;
      this.render();
      return;
    }

    if (it.kind === 'crop-move' && this.state.ui.cropRect) {
      const dx = pt.x - it.startPt.x;
      const dy = pt.y - it.startPt.y;
      const r = this.state.ui.cropRect;
      r.x = Math.max(0, Math.min(this.state.doc.width - r.w, it.startRect.x + dx));
      r.y = Math.max(0, Math.min(this.state.doc.height - r.h, it.startRect.y + dy));
      this.renderCropOverlay();
      return;
    }

    if (it.kind === 'crop-resize' && this.state.ui.cropRect) {
      const h = it.handle;
      const dx = pt.x - it.startPt.x;
      const dy = pt.y - it.startPt.y;
      let { x, y, w, h: ch } = it.startRect;
      if (h.includes('e')) w = Math.max(24, Math.min(this.state.doc.width - x, w + dx));
      if (h.includes('s')) ch = Math.max(24, Math.min(this.state.doc.height - y, ch + dy));
      if (h.includes('w')) {
        const nx = Math.max(0, Math.min(x + w - 24, x + dx));
        w = w + (x - nx);
        x = nx;
      }
      if (h.includes('n')) {
        const ny = Math.max(0, Math.min(y + ch - 24, y + dy));
        ch = ch + (y - ny);
        y = ny;
      }
      this.state.ui.cropRect = { x, y, w, h: ch };
      if (this.state.ui.cropAspect !== 'free') {
        const [aw, ah] = this.state.ui.cropAspect.split(':').map(Number);
        const ratio = aw / ah;
        const nh = Math.min(this.state.doc.height - y, w / ratio);
        this.state.ui.cropRect.h = Math.max(24, nh);
        this.state.ui.cropRect.w = this.state.ui.cropRect.h * ratio;
      }
      this.renderCropOverlay();
      this.cb.onCropChanged();
    }
  }

  drawBrushCursor(pt) {
    const tool = this.state.ui.tool;
    const isBrushLike = tool === 'brush' || tool === 'eraser' || (tool === 'wand' && this.state.toolOptions.wandMode === 'restore');
    if (!isBrushLike || this.interaction) return;
    const size = tool === 'eraser' ? this.state.toolOptions.eraserSize : this.state.toolOptions.brushSize;
    this.octx.clearRect(0, 0, this.overlay.width, this.overlay.height);
    this.octx.save();
    this.octx.strokeStyle = 'rgba(255,255,255,0.85)';
    this.octx.lineWidth = Math.max(1, 1.2 / this.state.ui.zoom);
    this.octx.beginPath();
    this.octx.arc(pt.x, pt.y, size / 2, 0, Math.PI * 2);
    this.octx.stroke();
    this.octx.restore();
  }

  onPointerUp(e) {
    this.activePointers.delete(e.pointerId);
    if (!this.interaction) return;
    const it = this.interaction;
    this.interaction = null;

    if (it.kind === 'pan') {
      this.updateCursor();
      return;
    }
    if (it.kind === 'move' && it.moved) {
      this.cb.onCommitHistory('Move layer');
      this.cb.onLayerMutated();
    } else if (it.kind === 'resize') {
      this.cb.onCommitHistory('Resize layer');
      this.cb.onLayerMutated();
    } else if (it.kind === 'rotate') {
      this.cb.onCommitHistory('Rotate layer');
      this.cb.onLayerMutated();
    } else if (it.kind === 'paint') {
      const label = it.mode === 'erase' ? 'Erase pixels' : it.mode === 'restore' ? 'Restore pixels' : 'Brush stroke';
      this.cb.onCommitHistory(label);
      this.cb.onLayerMutated();
    } else if (it.kind === 'crop-move' || it.kind === 'crop-resize') {
      this.cb.onCropChanged();
    }
  }
}
