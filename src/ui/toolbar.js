import { ICONS } from './icons.js';
import { SHAPE_KINDS, FONT_FAMILIES } from '../core/state.js';

export const TOOLS = [
  { id: 'move', label: 'Move & Transform (V)', short: 'Move', icon: ICONS.move, key: 'V' },
  { id: 'crop', label: 'Crop Canvas (C)', short: 'Crop', icon: ICONS.crop, key: 'C' },
  { sep: true },
  { id: 'wand', label: 'Background Eraser / Magic Wand (W)', short: 'BG Wand', icon: ICONS.wand, key: 'W' },
  { id: 'brush', label: 'Brush (B)', short: 'Brush', icon: ICONS.brush, key: 'B' },
  { id: 'eraser', label: 'Eraser (E)', short: 'Eraser', icon: ICONS.eraser, key: 'E' },
  { id: 'fill', label: 'Fill / Color Bucket (G)', short: 'Fill', icon: ICONS.fill, key: 'G' },
  { id: 'eyedropper', label: 'Eyedropper (I)', short: 'Pick', icon: ICONS.eyedropper, key: 'I' },
  { sep: true },
  { id: 'text', label: 'Text (T)', short: 'Text', icon: ICONS.text, key: 'T' },
  { id: 'shape', label: 'Shapes (U)', short: 'Shape', icon: ICONS.shapes, key: 'U' },
  { id: 'sticker', label: 'Stickers (S)', short: 'Sticker', icon: ICONS.sticker, key: 'S' },
  { sep: true },
  { id: 'hand', label: 'Pan Canvas (H)', short: 'Pan', icon: ICONS.hand, key: 'H' },
  { id: 'zoom', label: 'Zoom (Z)', short: 'Zoom', icon: ICONS.zoom, key: 'Z' },
];

export function renderTopbar(el, state, history, handlers) {
  const zoomPct = Math.round(state.ui.zoom * 100);
  el.innerHTML = `
    <div class="topbar-left">
      <div class="topbar-brand">
        ${ICONS.logo}
        <span class="brand-name">LumaStudio</span>
      </div>
      <button id="btn-new" class="btn btn-ghost btn-sm" type="button" title="New canvas">
        ${ICONS.plus}<span class="topbar-btn-label">New</span>
      </button>
      <button id="btn-open" class="btn btn-secondary btn-sm" type="button" title="Open photo (Ctrl+O)">
        ${ICONS.upload}<span class="topbar-btn-label">Open</span>
      </button>
      <button id="btn-add-image" class="btn btn-ghost btn-sm" type="button" title="Add image as layer">
        ${ICONS.imageAdd}<span class="topbar-btn-label">Add Layer</span>
      </button>
      <input
        id="doc-name-input"
        class="doc-name-input"
        type="text"
        value="${escapeAttr(state.doc.name)}"
        aria-label="Document name"
        title="Rename document"
      />
    </div>

    <div class="topbar-center">
      <div class="zoom-pill">
        <button id="btn-zoom-out" type="button" title="Zoom out (Ctrl+-)">−</button>
        <span id="zoom-readout" class="zoom-readout" title="Click to fit canvas">${zoomPct}%</span>
        <button id="btn-zoom-in" type="button" title="Zoom in (Ctrl++)">+</button>
      </div>
      <button id="btn-fit" class="btn btn-ghost btn-sm" type="button" title="Fit to screen (Ctrl+0)">Fit</button>
      <button id="btn-resize-doc" class="btn btn-ghost btn-sm" type="button" title="Resize canvas or image">
        ${ICONS.resize}<span class="topbar-btn-label">Resize</span>
      </button>
    </div>

    <div class="topbar-right">
      <button id="btn-undo" class="icon-btn" type="button" title="Undo (Ctrl+Z)" ${history.canUndo() ? '' : 'disabled'}>
        ${ICONS.undo}
      </button>
      <button id="btn-redo" class="icon-btn" type="button" title="Redo (Ctrl+Shift+Z)" ${history.canRedo() ? '' : 'disabled'}>
        ${ICONS.redo}
      </button>
      <span class="divider-v"></span>
      <button id="btn-shortcuts" class="icon-btn" type="button" title="Keyboard shortcuts (?)">
        ${ICONS.keyboard}
      </button>
      <button id="btn-export" class="btn btn-primary btn-sm" type="button" title="Export PNG, JPG, or WebP (Ctrl+S)">
        ${ICONS.download}<span>Export</span>
      </button>
    </div>
  `;

  el.querySelector('#btn-new').onclick = handlers.onNew;
  el.querySelector('#btn-open').onclick = handlers.onOpen;
  el.querySelector('#btn-add-image').onclick = handlers.onAddImageLayer;
  el.querySelector('#btn-undo').onclick = handlers.onUndo;
  el.querySelector('#btn-redo').onclick = handlers.onRedo;
  el.querySelector('#btn-zoom-in').onclick = () => handlers.onZoomStep(1.25);
  el.querySelector('#btn-zoom-out').onclick = () => handlers.onZoomStep(0.8);
  el.querySelector('#zoom-readout').onclick = handlers.onZoomFit;
  el.querySelector('#btn-fit').onclick = handlers.onZoomFit;
  el.querySelector('#btn-resize-doc').onclick = handlers.onResizeDoc;
  el.querySelector('#btn-shortcuts').onclick = handlers.onShowShortcuts;
  el.querySelector('#btn-export').onclick = handlers.onExport;

  const nameInput = el.querySelector('#doc-name-input');
  nameInput.onchange = () => {
    const val = nameInput.value.trim();
    if (val) state.doc.name = val;
    else nameInput.value = state.doc.name;
  };
}

export function renderToolRail(el, state, handlers) {
  const buttons = TOOLS.map((t) => {
    if (t.sep) return `<div class="tool-sep" aria-hidden="true"></div>`;
    const active = state.ui.tool === t.id ? 'active' : '';
    return `<button class="tool-btn ${active}" type="button" data-tool="${t.id}" title="${t.label}" aria-label="${t.label}" aria-pressed="${state.ui.tool === t.id}">${t.icon}</button>`;
  }).join('');

  el.innerHTML = `
    ${buttons}
    <div class="swatches-pair" title="Foreground / Background Colors">
      <input id="rail-bg-color" type="color" class="color-swatch-input swatch-bg" value="${state.toolOptions.bgColor}" title="Background color" aria-label="Background color" />
      <input id="rail-fg-color" type="color" class="color-swatch-input swatch-fg" value="${state.toolOptions.fgColor}" title="Foreground color" aria-label="Foreground color" />
      <button id="rail-swap-colors" type="button" class="swatch-swap" title="Swap colors (X)" aria-label="Swap foreground and background colors">${ICONS.swap}</button>
    </div>
  `;

  el.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.onclick = () => handlers.onSelectTool(btn.dataset.tool);
  });

  el.querySelector('#rail-fg-color').oninput = (e) => handlers.onSetColors(e.target.value, undefined);
  el.querySelector('#rail-bg-color').oninput = (e) => handlers.onSetColors(undefined, e.target.value);
  el.querySelector('#rail-swap-colors').onclick = handlers.onSwapColors;
}

export function renderOptionsBar(el, state, handlers) {
  const tool = state.ui.tool;
  const opts = state.toolOptions;
  const activeLayer = state.doc.layers.find((l) => l.id === state.doc.activeLayerId) || null;
  let html = '';

  if (tool === 'move') {
    html = `
      <span class="opt-badge">Move</span>
      <div class="opt-group">
        <label class="opt-label" style="display:flex;align-items:center;gap:5px;cursor:pointer;">
          <input id="opt-autoselect" type="checkbox" ${opts.autoSelect ? 'checked' : ''} /> Auto-Select
        </label>
      </div>
      <span class="opt-sep"></span>
      <div class="opt-group">
        <span class="opt-label">Transform</span>
        <button id="opt-rot-ccw" class="icon-btn" type="button" title="Rotate layer -90°" ${activeLayer ? '' : 'disabled'}>${ICONS.rotateCCW}</button>
        <button id="opt-rot-cw" class="icon-btn" type="button" title="Rotate layer +90°" ${activeLayer ? '' : 'disabled'}>${ICONS.rotateCW}</button>
        <button id="opt-flip-h" class="icon-btn" type="button" title="Flip layer horizontally" ${activeLayer ? '' : 'disabled'}>${ICONS.flipH}</button>
        <button id="opt-flip-v" class="icon-btn" type="button" title="Flip layer vertically" ${activeLayer ? '' : 'disabled'}>${ICONS.flipV}</button>
      </div>
      <span class="opt-sep"></span>
      <div class="opt-group">
        <span class="opt-label">Align</span>
        <button id="opt-align-l" class="icon-btn" type="button" title="Align left" ${activeLayer ? '' : 'disabled'}>${ICONS.alignL}</button>
        <button id="opt-align-c" class="icon-btn" type="button" title="Center horizontally" ${activeLayer ? '' : 'disabled'}>${ICONS.alignC}</button>
        <button id="opt-align-r" class="icon-btn" type="button" title="Align right" ${activeLayer ? '' : 'disabled'}>${ICONS.alignR}</button>
        <button id="opt-align-t" class="icon-btn" type="button" title="Align top" ${activeLayer ? '' : 'disabled'}>${ICONS.alignT}</button>
        <button id="opt-align-m" class="icon-btn" type="button" title="Center vertically" ${activeLayer ? '' : 'disabled'}>${ICONS.alignM}</button>
        <button id="opt-align-b" class="icon-btn" type="button" title="Align bottom" ${activeLayer ? '' : 'disabled'}>${ICONS.alignB}</button>
      </div>
      <span class="opt-sep"></span>
      <div class="opt-group">
        <button id="opt-canvas-rot-cw" class="btn btn-ghost btn-sm" type="button" title="Rotate entire canvas 90° clockwise">Canvas 90°</button>
        <button id="opt-canvas-flip-h" class="btn btn-ghost btn-sm" type="button" title="Flip entire canvas horizontally">Flip Canvas</button>
      </div>
    `;
  } else if (tool === 'crop') {
    const cr = state.ui.cropRect;
    const dims = cr ? `${Math.round(cr.w)} × ${Math.round(cr.h)} px` : '—';
    html = `
      <span class="opt-badge">Crop</span>
      <div class="opt-group">
        <span class="opt-label">Ratio</span>
        <select id="opt-crop-aspect" class="opt-select">
          ${[
            ['free', 'Freeform'],
            ['1:1', '1:1 Square'],
            ['4:3', '4:3 Classic'],
            ['4:5', '4:5 Portrait'],
            ['16:9', '16:9 Wide'],
            ['9:16', '9:16 Story'],
          ]
            .map(([v, l]) => `<option value="${v}" ${state.ui.cropAspect === v ? 'selected' : ''}>${l}</option>`)
            .join('')}
        </select>
      </div>
      <span class="opt-sep"></span>
      <span class="opt-value mono" style="min-width:96px;text-align:left;">${dims}</span>
      <div class="opt-group">
        <button id="opt-crop-apply" class="btn btn-primary btn-sm" type="button">${ICONS.check} Apply Crop</button>
        <button id="opt-crop-reset" class="btn btn-secondary btn-sm" type="button">Reset</button>
        <button id="opt-crop-cancel" class="btn btn-ghost btn-sm" type="button">${ICONS.close} Cancel</button>
      </div>
    `;
  } else if (tool === 'brush') {
    html = `
      <span class="opt-badge">Brush</span>
      <div class="opt-group">
        <span class="opt-label">Color</span>
        <input id="opt-fg-color" type="color" class="color-swatch-input" value="${opts.fgColor}" />
      </div>
      <div class="opt-group">
        <span class="opt-label">Size</span>
        <input id="opt-brush-size" class="opt-range" type="range" min="1" max="160" value="${opts.brushSize}" />
        <span id="opt-brush-size-val" class="opt-value">${opts.brushSize}px</span>
      </div>
      <div class="opt-group">
        <span class="opt-label">Opacity</span>
        <input id="opt-brush-opacity" class="opt-range" type="range" min="5" max="100" value="${Math.round(opts.brushOpacity * 100)}" />
        <span id="opt-brush-opacity-val" class="opt-value">${Math.round(opts.brushOpacity * 100)}%</span>
      </div>
      <div class="opt-group">
        <span class="opt-label">Hardness</span>
        <input id="opt-brush-hard" class="opt-range" type="range" min="5" max="100" value="${Math.round(opts.brushHardness * 100)}" />
        <span id="opt-brush-hard-val" class="opt-value">${Math.round(opts.brushHardness * 100)}%</span>
      </div>
    `;
  } else if (tool === 'eraser') {
    html = `
      <span class="opt-badge">Eraser</span>
      <div class="opt-group">
        <span class="opt-label">Size</span>
        <input id="opt-eraser-size" class="opt-range" type="range" min="2" max="200" value="${opts.eraserSize}" />
        <span id="opt-eraser-size-val" class="opt-value">${opts.eraserSize}px</span>
      </div>
      <div class="opt-group">
        <span class="opt-label">Hardness</span>
        <input id="opt-eraser-hard" class="opt-range" type="range" min="5" max="100" value="${Math.round(opts.eraserHardness * 100)}" />
        <span id="opt-eraser-hard-val" class="opt-value">${Math.round(opts.eraserHardness * 100)}%</span>
      </div>
      <span class="opt-sep"></span>
      <button id="opt-restore-orig" class="btn btn-secondary btn-sm" type="button" ${activeLayer?.originalCanvas ? '' : 'disabled'}>Restore Original</button>
    `;
  } else if (tool === 'wand') {
    html = `
      <span class="opt-badge">BG Remover</span>
      <button id="opt-auto-bg" class="btn btn-primary btn-sm" type="button">${ICONS.sparkles} Auto Remove BG</button>
      <span class="opt-sep"></span>
      <div class="opt-group">
        <span class="opt-label">Click Mode</span>
        <select id="opt-wand-mode" class="opt-select">
          <option value="erase" ${opts.wandMode === 'erase' ? 'selected' : ''}>Erase Color</option>
          <option value="restore" ${opts.wandMode === 'restore' ? 'selected' : ''}>Restore Brush</option>
        </select>
      </div>
      <div class="opt-group">
        <span class="opt-label">Tolerance</span>
        <input id="opt-wand-tol" class="opt-range" type="range" min="4" max="120" value="${opts.wandTolerance}" />
        <span id="opt-wand-tol-val" class="opt-value">${opts.wandTolerance}</span>
      </div>
      <div class="opt-group">
        <span class="opt-label">Feather</span>
        <input id="opt-wand-feather" class="opt-range" type="range" min="0" max="60" value="${opts.wandFeather}" />
        <span id="opt-wand-feather-val" class="opt-value">${opts.wandFeather}</span>
      </div>
      <label class="opt-label" style="display:flex;align-items:center;gap:4px;cursor:pointer;">
        <input id="opt-wand-contig" type="checkbox" ${opts.wandContiguous ? 'checked' : ''} /> Contiguous
      </label>
      <button id="opt-restore-orig" class="btn btn-secondary btn-sm" type="button" ${activeLayer?.originalCanvas ? '' : 'disabled'}>Restore</button>
    `;
  } else if (tool === 'text') {
    html = `
      <span class="opt-badge">Text</span>
      <button id="opt-add-text" class="btn btn-primary btn-sm" type="button">${ICONS.plus} Add Text</button>
      <span class="opt-sep"></span>
      <select id="opt-text-font" class="opt-select" style="max-width:140px;">
        ${FONT_FAMILIES.map((f) => `<option value="${escapeAttr(f.id)}" ${opts.textFont === f.id ? 'selected' : ''}>${f.label}</option>`).join('')}
      </select>
      <input id="opt-text-color" type="color" class="color-swatch-input" value="${opts.textColor}" />
      <div class="opt-group">
        <span class="opt-label">Size</span>
        <input id="opt-text-size" class="opt-range" type="range" min="16" max="200" value="${opts.textSize}" />
        <span id="opt-text-size-val" class="opt-value">${opts.textSize}px</span>
      </div>
      <span class="opt-label">Click anywhere on canvas to place text · Double-click text to edit</span>
    `;
  } else if (tool === 'shape') {
    html = `
      <span class="opt-badge">Shape</span>
      <select id="opt-shape-kind" class="opt-select">
        ${SHAPE_KINDS.map((s) => `<option value="${s.id}" ${opts.shapeKind === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}
      </select>
      <div class="opt-group">
        <span class="opt-label">Fill</span>
        <input id="opt-shape-fill" type="color" class="color-swatch-input" value="${opts.shapeFill}" />
      </div>
      <div class="opt-group">
        <span class="opt-label">Stroke</span>
        <input id="opt-shape-stroke" type="color" class="color-swatch-input" value="${opts.shapeStroke}" />
        <input id="opt-shape-sw" class="opt-range" type="range" min="0" max="24" value="${opts.shapeStrokeWidth}" style="width:64px;" />
        <span id="opt-shape-sw-val" class="opt-value">${opts.shapeStrokeWidth}px</span>
      </div>
      <button id="opt-add-shape" class="btn btn-primary btn-sm" type="button">${ICONS.plus} Add Shape</button>
    `;
  } else if (tool === 'sticker') {
    html = `
      <span class="opt-badge">Stickers</span>
      <span class="opt-label">Pick any sticker from the gallery to add it as a resizable layer</span>
      <button id="opt-open-stickers" class="btn btn-primary btn-sm" type="button">${ICONS.sticker} Open Stickers</button>
    `;
  } else if (tool === 'fill') {
    html = `
      <span class="opt-badge">Fill</span>
      <div class="opt-group">
        <span class="opt-label">Color</span>
        <input id="opt-fg-color" type="color" class="color-swatch-input" value="${opts.fgColor}" />
      </div>
      <div class="opt-group">
        <span class="opt-label">Tolerance</span>
        <input id="opt-wand-tol" class="opt-range" type="range" min="0" max="120" value="${opts.wandTolerance}" />
        <span id="opt-wand-tol-val" class="opt-value">${opts.wandTolerance}</span>
      </div>
      <span class="opt-label">Click a region to flood-fill with the foreground color</span>
    `;
  } else if (tool === 'eyedropper') {
    html = `
      <span class="opt-badge">Eyedropper</span>
      <div class="opt-group">
        <span class="opt-label">Picked</span>
        <input id="opt-fg-color" type="color" class="color-swatch-input" value="${opts.fgColor}" />
        <span class="opt-value mono" style="min-width:62px;">${opts.fgColor}</span>
      </div>
      <span class="opt-label">Click anywhere on the canvas to sample a color</span>
    `;
  } else if (tool === 'hand') {
    html = `
      <span class="opt-badge">Hand</span>
      <span class="opt-label">Drag the canvas to pan · Spacebar also pans temporarily</span>
      <button id="opt-fit" class="btn btn-secondary btn-sm" type="button">Reset View</button>
    `;
  } else if (tool === 'zoom') {
    html = `
      <span class="opt-badge">Zoom</span>
      <button id="opt-zoom-in" class="btn btn-secondary btn-sm" type="button">Zoom In</button>
      <button id="opt-zoom-out" class="btn btn-secondary btn-sm" type="button">Zoom Out</button>
      <button id="opt-zoom-100" class="btn btn-ghost btn-sm" type="button">100%</button>
      <button id="opt-fit" class="btn btn-ghost btn-sm" type="button">Fit</button>
      <span class="opt-label">Click canvas to zoom in · Alt+Click to zoom out</span>
    `;
  }

  el.innerHTML = html;

  const bindRange = (id, valId, suffix, fn) => {
    const input = el.querySelector(id);
    if (!input) return;
    const valEl = valId ? el.querySelector(valId) : null;
    input.oninput = () => {
      if (valEl) valEl.textContent = `${input.value}${suffix}`;
      fn(Number(input.value));
    };
  };

  const autoSel = el.querySelector('#opt-autoselect');
  if (autoSel) autoSel.onchange = () => { opts.autoSelect = autoSel.checked; };

  el.querySelector('#opt-rot-ccw')?.addEventListener('click', () => handlers.onLayerRotate(-90));
  el.querySelector('#opt-rot-cw')?.addEventListener('click', () => handlers.onLayerRotate(90));
  el.querySelector('#opt-flip-h')?.addEventListener('click', () => handlers.onLayerFlip('x'));
  el.querySelector('#opt-flip-v')?.addEventListener('click', () => handlers.onLayerFlip('y'));
  el.querySelector('#opt-align-l')?.addEventListener('click', () => handlers.onLayerAlign('left'));
  el.querySelector('#opt-align-c')?.addEventListener('click', () => handlers.onLayerAlign('centerX'));
  el.querySelector('#opt-align-r')?.addEventListener('click', () => handlers.onLayerAlign('right'));
  el.querySelector('#opt-align-t')?.addEventListener('click', () => handlers.onLayerAlign('top'));
  el.querySelector('#opt-align-m')?.addEventListener('click', () => handlers.onLayerAlign('centerY'));
  el.querySelector('#opt-align-b')?.addEventListener('click', () => handlers.onLayerAlign('bottom'));
  el.querySelector('#opt-canvas-rot-cw')?.addEventListener('click', () => handlers.onCanvasRotate(90));
  el.querySelector('#opt-canvas-flip-h')?.addEventListener('click', () => handlers.onCanvasFlip('x'));

  el.querySelector('#opt-crop-aspect')?.addEventListener('change', (e) => handlers.onCropAspect(e.target.value));
  el.querySelector('#opt-crop-apply')?.addEventListener('click', handlers.onCropApply);
  el.querySelector('#opt-crop-reset')?.addEventListener('click', handlers.onCropReset);
  el.querySelector('#opt-crop-cancel')?.addEventListener('click', handlers.onCropCancel);

  el.querySelector('#opt-fg-color')?.addEventListener('input', (e) => handlers.onSetColors(e.target.value, undefined));
  bindRange('#opt-brush-size', '#opt-brush-size-val', 'px', (v) => { opts.brushSize = v; });
  bindRange('#opt-brush-opacity', '#opt-brush-opacity-val', '%', (v) => { opts.brushOpacity = v / 100; });
  bindRange('#opt-brush-hard', '#opt-brush-hard-val', '%', (v) => { opts.brushHardness = v / 100; });

  bindRange('#opt-eraser-size', '#opt-eraser-size-val', 'px', (v) => { opts.eraserSize = v; });
  bindRange('#opt-eraser-hard', '#opt-eraser-hard-val', '%', (v) => { opts.eraserHardness = v / 100; });
  el.querySelector('#opt-restore-orig')?.addEventListener('click', handlers.onRestoreOriginal);

  el.querySelector('#opt-auto-bg')?.addEventListener('click', handlers.onAutoRemoveBg);
  el.querySelector('#opt-wand-mode')?.addEventListener('change', (e) => { opts.wandMode = e.target.value; });
  bindRange('#opt-wand-tol', '#opt-wand-tol-val', '', (v) => { opts.wandTolerance = v; });
  bindRange('#opt-wand-feather', '#opt-wand-feather-val', '', (v) => { opts.wandFeather = v; });
  el.querySelector('#opt-wand-contig')?.addEventListener('change', (e) => { opts.wandContiguous = e.target.checked; });

  el.querySelector('#opt-add-text')?.addEventListener('click', () => handlers.onAddText());
  el.querySelector('#opt-text-font')?.addEventListener('change', (e) => { opts.textFont = e.target.value; });
  el.querySelector('#opt-text-color')?.addEventListener('input', (e) => { opts.textColor = e.target.value; });
  bindRange('#opt-text-size', '#opt-text-size-val', 'px', (v) => { opts.textSize = v; });

  el.querySelector('#opt-shape-kind')?.addEventListener('change', (e) => { opts.shapeKind = e.target.value; });
  el.querySelector('#opt-shape-fill')?.addEventListener('input', (e) => { opts.shapeFill = e.target.value; });
  el.querySelector('#opt-shape-stroke')?.addEventListener('input', (e) => { opts.shapeStroke = e.target.value; });
  bindRange('#opt-shape-sw', '#opt-shape-sw-val', 'px', (v) => { opts.shapeStrokeWidth = v; });
  el.querySelector('#opt-add-shape')?.addEventListener('click', () => handlers.onAddShape());

  el.querySelector('#opt-open-stickers')?.addEventListener('click', handlers.onOpenStickersTab);
  el.querySelector('#opt-fit')?.addEventListener('click', handlers.onZoomFit);
  el.querySelector('#opt-zoom-in')?.addEventListener('click', () => handlers.onZoomStep(1.25));
  el.querySelector('#opt-zoom-out')?.addEventListener('click', () => handlers.onZoomStep(0.8));
  el.querySelector('#opt-zoom-100')?.addEventListener('click', handlers.onZoom100);
}

export function renderStatusBar(el, state, handlers) {
  const active = state.doc.layers.find((l) => l.id === state.doc.activeLayerId);
  el.innerHTML = `
    <div class="status-left">
      <span class="mono">${state.doc.width} × ${state.doc.height} px</span>
      <span>${state.doc.layers.length} layer${state.doc.layers.length === 1 ? '' : 's'}</span>
      ${active ? `<span>Active: <strong style="color:var(--text-secondary)">${escapeHtml(active.name)}</strong></span>` : ''}
      <span id="status-cursor" class="mono">—</span>
    </div>
    <div class="status-right">
      <span class="status-hint">Wheel: zoom · Space+drag: pan · Ctrl+Z/Y: undo/redo</span>
      <button id="btn-compare" class="compare-btn ${state.ui.compareOriginal ? 'active' : ''}" type="button" title="Toggle before / after comparison">
        ${ICONS.compare}<span>${state.ui.compareOriginal ? 'Original' : 'Compare'}</span>
      </button>
    </div>
  `;

  el.querySelector('#btn-compare').onclick = handlers.onToggleCompare;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function escapeAttr(str) {
  return escapeHtml(str);
}
