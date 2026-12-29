import './styles/main.css';
import {
  createDefaultState,
  createDefaultAdjustments,
  createImageLayer,
  createBlankLayer,
  createTextLayer,
  createShapeLayer,
  createStickerLayer,
  createRasterCanvas,
  cloneCanvas,
} from './core/state.js';
import { HistoryManager } from './core/history.js';
import { presetToAdjustments, applyCreativeEffectToCanvas } from './core/filters.js';
import { autoRemoveBackground } from './core/bgRemoval.js';
import { STICKERS, renderStickerToCanvas } from './core/stickers.js';
import { getRenderedLayerCanvas, measureTextLayer, compositeDocument } from './core/renderer.js';
import { renderTopbar, renderToolRail, renderOptionsBar, renderStatusBar } from './ui/toolbar.js';
import { CanvasController } from './ui/canvasController.js';
import {
  renderRightTabs,
  renderRightTabBody,
  renderLayersPanel,
  renderAdjustPanel,
  renderFiltersPanel,
  renderBackgroundPanel,
  renderMorePanel,
} from './ui/panels.js';
import {
  openNewDocModal,
  openResizeModal,
  openExportModal,
  openShortcutsModal,
} from './ui/modals.js';
import { ICONS } from './ui/icons.js';

const state = createDefaultState();
const history = new HistoryManager();

const els = {
  topbar: document.getElementById('topbar'),
  optionsBar: document.getElementById('options-bar'),
  toolRail: document.getElementById('tool-rail'),
  stage: document.getElementById('canvas-stage'),
  viewport: document.getElementById('canvas-viewport'),
  wrapper: document.getElementById('canvas-wrapper'),
  canvas: document.getElementById('main-canvas'),
  overlay: document.getElementById('overlay-canvas'),
  transformOverlay: document.getElementById('transform-overlay'),
  cropOverlay: document.getElementById('crop-overlay'),
  inlineTextEditor: document.getElementById('inline-text-editor'),
  emptyState: document.getElementById('empty-state'),
  dropBanner: document.getElementById('drop-banner'),
  rightTabs: document.getElementById('right-tabs'),
  rightTabBody: document.getElementById('right-tab-content'),
  layersPane: document.getElementById('layers-pane'),
  statusBar: document.getElementById('status-bar'),
  mobileDock: document.getElementById('mobile-dock'),
  mobileDrawer: document.getElementById('mobile-drawer'),
  mobileDrawerTitle: document.getElementById('mobile-drawer-title'),
  mobileDrawerBody: document.getElementById('mobile-drawer-body'),
  mobileDrawerClose: document.getElementById('mobile-drawer-close'),
  modalRoot: document.getElementById('modal-root'),
  toastRoot: document.getElementById('toast-root'),
  fileOpen: document.getElementById('file-input-open'),
  fileLayer: document.getElementById('file-input-layer'),
  fileBg: document.getElementById('file-input-bg'),
};

function showToast(message, tone = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${tone}`;
  el.textContent = message;
  els.toastRoot.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 200ms ease';
    setTimeout(() => el.remove(), 220);
  }, 2400);
}

function getActiveLayer() {
  return state.doc.layers.find((l) => l.id === state.doc.activeLayerId) || null;
}

function commitHistory(label) {
  history.push(state.doc, label);
  renderChrome();
}

function loadImageFileToCanvas(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = createRasterCanvas(img.naturalWidth, img.naturalHeight);
      c.getContext('2d').drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      resolve({ canvas: c, width: img.naturalWidth, height: img.naturalHeight, name: file.name });
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function loadImageUrlToCanvas(url, name = 'Sample Studio Photo') {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = createRasterCanvas(img.naturalWidth, img.naturalHeight);
      c.getContext('2d').drawImage(img, 0, 0);
      resolve({ canvas: c, width: img.naturalWidth, height: img.naturalHeight, name });
    };
    img.onerror = reject;
    img.src = url;
  });
}

const controller = new CanvasController(state, els, {
  onCommitHistory: (label) => {
    commitHistory(label);
    renderPanels();
  },
  onLayerMutated: () => {
    renderLayersPanel(els.layersPane, state, handlers);
    if (state.ui.mobileDrawerOpen && state.ui.mobileDrawerTab === 'layers') renderMobileDrawer();
  },
  onSelectionChanged: () => {
    renderAll();
  },
  onZoomChanged: () => {
    const readout = document.getElementById('zoom-readout');
    if (readout) readout.textContent = `${Math.round(state.ui.zoom * 100)}%`;
  },
  onCropChanged: () => {
    renderOptionsBar(els.optionsBar, state, handlers);
  },
  onColorPicked: (hex) => {
    state.toolOptions.fgColor = hex;
    showToast(`Picked ${hex}`, 'info');
    renderToolRail(els.toolRail, state, handlers);
    renderOptionsBar(els.optionsBar, state, handlers);
  },
  onPlaceTextAt: (x, y) => {
    handlers.onAddText(x, y);
  },
  onPlaceShapeAt: (x, y) => {
    handlers.onAddShape(x, y);
  },
  onToast: showToast,
});

const handlers = {
  onNew: () => {
    openNewDocModal(els.modalRoot, ({ width, height, bg }) => {
      state.doc.name = 'Untitled Design';
      state.doc.width = width;
      state.doc.height = height;
      state.doc.hasContent = true;
      state.doc.layers = [];
      state.doc.background = {
        mode: bg === 'transparent' ? 'transparent' : 'solid',
        color: bg === 'white' ? '#ffffff' : '#131722',
        gradientId: 'studio-dark',
        imageCanvas: null,
        imageName: '',
      };
      const base = createBlankLayer(width, height, 'Layer 1');
      state.doc.layers.push(base);
      state.doc.activeLayerId = base.id;
      history.clear();
      commitHistory('New canvas');
      renderAll();
      controller.fitToViewport();
      showToast(`Created ${width} × ${height} canvas`, 'success');
    });
  },

  onOpen: () => els.fileOpen.click(),
  onAddImageLayer: () => els.fileLayer.click(),
  onUploadBgImage: () => els.fileBg.click(),

  onUndo: () => {
    const lbl = history.undo(state.doc);
    if (lbl) {
      state.ui.cropRect = null;
      renderAll();
      showToast(`Undo: ${lbl}`);
    }
  },
  onRedo: () => {
    const lbl = history.redo(state.doc);
    if (lbl) {
      state.ui.cropRect = null;
      renderAll();
      showToast(`Redo: ${lbl}`);
    }
  },
  onJumpHistory: (idx) => {
    const lbl = history.jumpTo(state.doc, idx);
    if (lbl) {
      renderAll();
      showToast(`Restored: ${lbl}`);
    }
  },

  onZoomStep: (factor) => {
    state.ui.zoom = Math.max(0.08, Math.min(6, state.ui.zoom * factor));
    controller.updateWrapperTransform();
    controller.renderOverlays();
    renderTopbar(els.topbar, state, history, handlers);
  },
  onZoomFit: () => {
    controller.fitToViewport();
    renderTopbar(els.topbar, state, history, handlers);
  },
  onZoom100: () => {
    state.ui.zoom = 1;
    state.ui.panX = 0;
    state.ui.panY = 0;
    controller.updateWrapperTransform();
    controller.renderOverlays();
    renderTopbar(els.topbar, state, history, handlers);
  },

  onResizeDoc: () => {
    if (!state.doc.hasContent) return;
    openResizeModal(els.modalRoot, state.doc, ({ width, height, scaleLayers }) => {
      const sx = width / state.doc.width;
      const sy = height / state.doc.height;
      state.doc.width = width;
      state.doc.height = height;
      if (scaleLayers) {
        for (const l of state.doc.layers) {
          l.x *= sx;
          l.y *= sy;
          l.width *= sx;
          l.height *= sy;
          if (l.type === 'text') l.fontSize = Math.max(8, l.fontSize * ((sx + sy) / 2));
          l.canvasVersion = (l.canvasVersion || 1) + 1;
        }
      }
      commitHistory('Resize canvas');
      renderAll();
      controller.fitToViewport();
      showToast(`Resized to ${width} × ${height} px`, 'success');
    });
  },

  onShowShortcuts: () => openShortcutsModal(els.modalRoot),
  onExport: () => {
    if (!state.doc.hasContent) {
      showToast('Open or create a canvas first.', 'warn');
      return;
    }
    openExportModal(els.modalRoot, state.doc, (filename) => {
      showToast(`Downloaded ${filename}`, 'success');
    });
  },

  onSelectTool: (toolId) => {
    if (controller.editingTextLayerId) controller.commitInlineTextEdit();
    state.ui.tool = toolId;
    if (toolId === 'crop') {
      controller.ensureCropRect();
    } else {
      state.ui.cropRect = null;
    }
    if (toolId === 'sticker') {
      state.ui.rightTab = 'more';
      if (window.innerWidth <= 768) {
        state.ui.mobileDrawerOpen = true;
        state.ui.mobileDrawerTab = 'more';
      }
    } else if (toolId === 'wand') {
      state.ui.rightTab = 'bg';
    }
    renderAll();
  },

  onOpenStickersTab: () => {
    state.ui.rightTab = 'more';
    if (window.innerWidth <= 768) {
      state.ui.mobileDrawerOpen = true;
      state.ui.mobileDrawerTab = 'more';
    }
    renderPanels();
    renderMobileDrawer();
  },

  onSetColors: (fg, bg) => {
    if (fg !== undefined) state.toolOptions.fgColor = fg;
    if (bg !== undefined) state.toolOptions.bgColor = bg;
    renderToolRail(els.toolRail, state, handlers);
    renderOptionsBar(els.optionsBar, state, handlers);
  },

  onSwapColors: () => {
    const tmp = state.toolOptions.fgColor;
    state.toolOptions.fgColor = state.toolOptions.bgColor;
    state.toolOptions.bgColor = tmp;
    renderToolRail(els.toolRail, state, handlers);
    renderOptionsBar(els.optionsBar, state, handlers);
  },

  onLayerRotate: (deg) => {
    const l = getActiveLayer();
    if (!l || l.locked) return;
    l.rotation = ((l.rotation || 0) + deg) % 360;
    commitHistory(`Rotate layer ${deg}°`);
    renderAll();
  },

  onLayerFlip: (axis) => {
    const l = getActiveLayer();
    if (!l || l.locked) return;
    if (axis === 'x') l.flipX = !l.flipX;
    else l.flipY = !l.flipY;
    commitHistory(axis === 'x' ? 'Flip horizontal' : 'Flip vertical');
    renderAll();
  },

  onLayerAlign: (edge) => {
    const l = getActiveLayer();
    if (!l || l.locked) return;
    if (edge === 'left') l.x = 0;
    else if (edge === 'centerX') l.x = (state.doc.width - l.width) / 2;
    else if (edge === 'right') l.x = state.doc.width - l.width;
    else if (edge === 'top') l.y = 0;
    else if (edge === 'centerY') l.y = (state.doc.height - l.height) / 2;
    else if (edge === 'bottom') l.y = state.doc.height - l.height;
    commitHistory(`Align ${edge}`);
    renderAll();
  },

  onCanvasRotate: (deg) => {
    const oldW = state.doc.width;
    const oldH = state.doc.height;
    const cw = deg >= 0;
    state.doc.width = oldH;
    state.doc.height = oldW;
    for (const l of state.doc.layers) {
      const cx = l.x + l.width / 2;
      const cy = l.y + l.height / 2;
      const ncx = cw ? oldH - cy : cy;
      const ncy = cw ? cx : oldW - cx;
      l.x = ncx - l.width / 2;
      l.y = ncy - l.height / 2;
      l.rotation = ((l.rotation || 0) + deg) % 360;
    }
    commitHistory('Rotate canvas 90°');
    renderAll();
    controller.fitToViewport();
    showToast('Canvas rotated 90°', 'success');
  },

  onCanvasFlip: (axis) => {
    for (const l of state.doc.layers) {
      if (axis === 'x') {
        l.x = state.doc.width - (l.x + l.width);
        l.flipX = !l.flipX;
      } else {
        l.y = state.doc.height - (l.y + l.height);
        l.flipY = !l.flipY;
      }
    }
    commitHistory('Flip canvas');
    renderAll();
    showToast('Canvas flipped', 'success');
  },

  onCropAspect: (aspect) => controller.applyCropAspect(aspect),
  onCropReset: () => {
    state.ui.cropRect = null;
    controller.ensureCropRect();
    renderOptionsBar(els.optionsBar, state, handlers);
  },
  onCropCancel: () => {
    state.ui.cropRect = null;
    state.ui.tool = 'move';
    renderAll();
  },
  onCropApply: () => {
    const r = state.ui.cropRect;
    if (!r) return;
    const x = Math.round(r.x);
    const y = Math.round(r.y);
    const w = Math.max(24, Math.round(r.w));
    const h = Math.max(24, Math.round(r.h));
    state.doc.width = w;
    state.doc.height = h;
    for (const l of state.doc.layers) {
      l.x -= x;
      l.y -= y;
    }
    state.ui.cropRect = null;
    state.ui.tool = 'move';
    commitHistory('Crop canvas');
    renderAll();
    controller.fitToViewport();
    showToast(`Cropped to ${w} × ${h} px`, 'success');
  },

  onAddText: (x, y) => {
    const opts = state.toolOptions;
    const layer = createTextLayer({
      text: 'Your Text',
      fontFamily: opts.textFont,
      fontSize: opts.textSize,
      color: opts.textColor,
      bold: opts.textBold,
      italic: opts.textItalic,
    });
    const m = measureTextLayer(layer);
    layer.width = m.width;
    layer.height = m.height;
    layer.x = (x ?? state.doc.width / 2) - layer.width / 2;
    layer.y = (y ?? state.doc.height / 2) - layer.height / 2;
    state.doc.layers.push(layer);
    state.doc.activeLayerId = layer.id;
    state.ui.tool = 'move';
    state.ui.rightTab = 'adjust';
    commitHistory('Add text');
    renderAll();
    controller.startInlineTextEdit(layer);
  },

  onAddShape: (x, y) => {
    const opts = state.toolOptions;
    const w = Math.round(Math.min(280, state.doc.width * 0.28));
    const h = opts.shapeKind === 'circle' || opts.shapeKind === 'star' || opts.shapeKind === 'heart' || opts.shapeKind === 'pentagon' || opts.shapeKind === 'hexagon'
      ? w
      : Math.round(w * 0.72);
    const layer = createShapeLayer({
      shapeKind: opts.shapeKind,
      width: w,
      height: h,
      x: (x ?? state.doc.width / 2) - w / 2,
      y: (y ?? state.doc.height / 2) - h / 2,
      fill: opts.shapeFill,
      stroke: opts.shapeStroke,
      strokeWidth: opts.shapeStrokeWidth,
      cornerRadius: opts.shapeRadius,
    });
    state.doc.layers.push(layer);
    state.doc.activeLayerId = layer.id;
    state.ui.tool = 'move';
    state.ui.rightTab = 'adjust';
    commitHistory(`Add ${layer.name}`);
    renderAll();
  },

  onAddSticker: async (stickerId) => {
    const sticker = STICKERS.find((s) => s.id === stickerId);
    if (!sticker) return;
    try {
      const c = await renderStickerToCanvas(sticker, 512);
      const size = Math.round(Math.min(240, Math.min(state.doc.width, state.doc.height) * 0.28));
      const layer = createStickerLayer({
        stickerId,
        name: sticker.name,
        canvas: c,
        size,
        x: state.doc.width / 2 - size / 2,
        y: state.doc.height / 2 - size / 2,
      });
      state.doc.layers.push(layer);
      state.doc.activeLayerId = layer.id;
      state.ui.tool = 'move';
      commitHistory(`Add ${sticker.name}`);
      renderAll();
      showToast(`Added ${sticker.name}`, 'success');
    } catch {
      showToast('Could not add sticker.', 'warn');
    }
  },

  onAdjustmentInput: (key, val) => {
    const l = getActiveLayer();
    if (!l) return;
    l.adjustments[key] = val;
    l.adjustments.preset = 'custom';
    controller.render();
  },
  onAdjustmentCommit: (label) => {
    commitHistory(`Adjust ${label}`);
    renderLayersPanel(els.layersPane, state, handlers);
  },
  onResetAdjustments: () => {
    const l = getActiveLayer();
    if (!l) return;
    l.adjustments = createDefaultAdjustments();
    commitHistory('Reset adjustments');
    renderAll();
    showToast('Adjustments reset');
  },

  onApplyPreset: (presetId) => {
    const l = getActiveLayer();
    if (!l) return;
    l.adjustments = presetToAdjustments(presetId);
    commitHistory(`Filter: ${presetId}`);
    renderAll();
    showToast(`Applied ${presetId} filter`);
  },

  onCreativeEffect: (effectId) => {
    const l = getActiveLayer();
    if (!l || l.locked) return;
    if (!l.canvas) {
      showToast('Creative effects work on image/raster layers.', 'warn');
      return;
    }
    l.canvas = cloneCanvas(l.canvas);
    applyCreativeEffectToCanvas(l.canvas, effectId);
    l.canvasVersion = (l.canvasVersion || 1) + 1;
    commitHistory(`Effect: ${effectId}`);
    renderAll();
    showToast(`Applied ${effectId.replace('-', ' ')}`, 'success');
  },

  onTextProp: (key, val, commit) => {
    const l = getActiveLayer();
    if (!l || l.type !== 'text') return;
    const cx = l.x + l.width / 2;
    const cy = l.y + l.height / 2;
    l[key] = val;
    if (key === 'text') l.name = val.split('\n')[0].slice(0, 22) || 'Text Layer';
    const m = measureTextLayer(l);
    l.width = m.width;
    l.height = m.height;
    l.x = cx - l.width / 2;
    l.y = cy - l.height / 2;
    l.canvasVersion = (l.canvasVersion || 1) + 1;
    controller.render();
    if (commit) {
      commitHistory('Update text');
      renderPanels();
    }
  },

  onShapeProp: (key, val, commit) => {
    const l = getActiveLayer();
    if (!l || l.type !== 'shape') return;
    l[key] = val;
    l.canvasVersion = (l.canvasVersion || 1) + 1;
    controller.render();
    if (commit) {
      commitHistory('Update shape');
      renderPanels();
    }
  },

  onAutoRemoveBg: () => {
    const l = getActiveLayer();
    if (!l || !l.canvas || l.locked) {
      showToast('Select an image layer to remove its background.', 'warn');
      return;
    }
    l.canvas = cloneCanvas(l.canvas);
    const { removedRatio } = autoRemoveBackground(l.canvas, {
      tolerance: state.toolOptions.wandTolerance,
      feather: state.toolOptions.wandFeather,
      contiguous: state.toolOptions.wandContiguous,
      defringe: state.toolOptions.wandDefringe,
    });
    l.canvasVersion = (l.canvasVersion || 1) + 1;
    commitHistory('Auto remove background');
    renderAll();
    const pct = Math.round(removedRatio * 100);
    showToast(
      pct > 0 ? `Background removed (${pct}% cleared). Fine-tune with Tolerance or Eraser.` : 'No background matched — try raising Tolerance or use Pick Color.',
      pct > 0 ? 'success' : 'warn'
    );
  },

  onRestoreOriginal: () => {
    const l = getActiveLayer();
    if (!l || !l.originalCanvas) return;
    l.canvas = cloneCanvas(l.originalCanvas);
    l.canvasVersion = (l.canvasVersion || 1) + 1;
    commitHistory('Restore original');
    renderAll();
    showToast('Restored original layer pixels', 'success');
  },

  onSetBgMode: (mode) => {
    state.doc.background.mode = mode;
    if (mode === 'image' && !state.doc.background.imageCanvas) {
      els.fileBg.click();
    }
    commitHistory(`Background: ${mode}`);
    renderAll();
  },
  onSetBgColor: (color, commit) => {
    state.doc.background.mode = 'solid';
    state.doc.background.color = color;
    controller.render();
    if (commit) {
      commitHistory('Background color');
      renderPanels();
    }
  },
  onSetBgGradient: (gradId) => {
    state.doc.background.mode = 'gradient';
    state.doc.background.gradientId = gradId;
    commitHistory('Background gradient');
    renderAll();
  },

  onRightTab: (tab) => {
    state.ui.rightTab = tab;
    renderPanels();
  },

  onNewBlankLayer: () => {
    const layer = createBlankLayer(state.doc.width, state.doc.height, `Layer ${state.doc.layers.length + 1}`);
    state.doc.layers.push(layer);
    state.doc.activeLayerId = layer.id;
    commitHistory('New layer');
    renderAll();
  },

  onSelectLayer: (id) => {
    state.doc.activeLayerId = id;
    renderAll();
  },
  onRenameLayer: (id, name) => {
    const l = state.doc.layers.find((x) => x.id === id);
    if (!l) return;
    l.name = name;
    commitHistory('Rename layer');
    renderPanels();
  },
  onToggleLayerVis: (id) => {
    const l = state.doc.layers.find((x) => x.id === id);
    if (!l) return;
    l.visible = !l.visible;
    commitHistory(l.visible ? 'Show layer' : 'Hide layer');
    renderAll();
  },
  onToggleLayerLock: (id) => {
    const l = state.doc.layers.find((x) => x.id === id);
    if (!l) return;
    l.locked = !l.locked;
    commitHistory(l.locked ? 'Lock layer' : 'Unlock layer');
    renderAll();
  },
  onLayerBlend: (mode) => {
    const l = getActiveLayer();
    if (!l) return;
    l.blendMode = mode;
    commitHistory('Blend mode');
    renderAll();
  },
  onLayerOpacity: (val, commit) => {
    const l = getActiveLayer();
    if (!l) return;
    l.opacity = val;
    controller.render();
    if (commit) commitHistory('Layer opacity');
  },
  onMoveLayerOrder: (delta) => {
    const idx = state.doc.layers.findIndex((l) => l.id === state.doc.activeLayerId);
    if (idx < 0) return;
    const target = idx + delta;
    if (target < 0 || target >= state.doc.layers.length) return;
    const [item] = state.doc.layers.splice(idx, 1);
    state.doc.layers.splice(target, 0, item);
    commitHistory('Reorder layer');
    renderAll();
  },
  onReorderLayers: (srcId, targetId) => {
    const layers = state.doc.layers;
    const sIdx = layers.findIndex((l) => l.id === srcId);
    const tIdx = layers.findIndex((l) => l.id === targetId);
    if (sIdx < 0 || tIdx < 0) return;
    const [item] = layers.splice(sIdx, 1);
    layers.splice(tIdx, 0, item);
    commitHistory('Reorder layers');
    renderAll();
  },
  onDuplicateLayer: () => {
    const l = getActiveLayer();
    if (!l) return;
    const copy = {
      ...JSON.parse(JSON.stringify({ ...l, canvas: undefined, originalCanvas: undefined, _filteredCanvas: undefined, _filterKey: undefined })),
      id: `${l.type}_${Date.now().toString(36)}_d`,
      name: `${l.name} Copy`,
      x: l.x + 24,
      y: l.y + 24,
    };
    if (l.canvas) copy.canvas = cloneCanvas(l.canvas);
    if (l.originalCanvas) copy.originalCanvas = cloneCanvas(l.originalCanvas);
    state.doc.layers.push(copy);
    state.doc.activeLayerId = copy.id;
    commitHistory('Duplicate layer');
    renderAll();
  },
  onMergeDown: () => {
    const idx = state.doc.layers.findIndex((l) => l.id === state.doc.activeLayerId);
    if (idx <= 0) {
      showToast('Need a layer below to merge down.', 'warn');
      return;
    }
    const upper = state.doc.layers[idx];
    const lower = state.doc.layers[idx - 1];
    const mergedCanvas = createRasterCanvas(state.doc.width, state.doc.height);
    const ctx = mergedCanvas.getContext('2d');
    for (const l of [lower, upper]) {
      if (!l.visible) continue;
      const src = getRenderedLayerCanvas(l, false);
      if (!src) continue;
      ctx.save();
      ctx.globalAlpha = l.opacity ?? 1;
      ctx.globalCompositeOperation = l.blendMode || 'source-over';
      ctx.translate(l.x + l.width / 2, l.y + l.height / 2);
      if (l.rotation) ctx.rotate((l.rotation * Math.PI) / 180);
      ctx.scale(l.flipX ? -1 : 1, l.flipY ? -1 : 1);
      ctx.drawImage(src, -l.width / 2, -l.height / 2, l.width, l.height);
      ctx.restore();
    }
    const merged = createImageLayer({ name: `${lower.name} + ${upper.name}`, canvas: mergedCanvas, type: 'raster' });
    state.doc.layers.splice(idx - 1, 2, merged);
    state.doc.activeLayerId = merged.id;
    commitHistory('Merge down');
    renderAll();
  },
  onFlatten: () => {
    if (state.doc.layers.length < 2) return;
    const flat = createRasterCanvas(state.doc.width, state.doc.height);
    compositeDocument(flat.getContext('2d'), state.doc, { includeBackground: true });
    state.doc.background.mode = 'transparent';
    const layer = createImageLayer({ name: 'Flattened Image', canvas: flat, type: 'raster' });
    state.doc.layers = [layer];
    state.doc.activeLayerId = layer.id;
    commitHistory('Flatten image');
    renderAll();
    showToast('All layers flattened', 'success');
  },
  onDeleteLayer: () => {
    const idx = state.doc.layers.findIndex((l) => l.id === state.doc.activeLayerId);
    if (idx < 0) return;
    state.doc.layers.splice(idx, 1);
    const next = state.doc.layers[Math.min(idx, state.doc.layers.length - 1)];
    state.doc.activeLayerId = next ? next.id : null;
    commitHistory('Delete layer');
    renderAll();
  },
  onToggleCompare: () => {
    state.ui.compareOriginal = !state.ui.compareOriginal;
    renderStatusBar(els.statusBar, state, handlers);
    controller.render();
  },
  onCommitHistory: commitHistory,
};

function renderChrome() {
  renderTopbar(els.topbar, state, history, handlers);
  renderToolRail(els.toolRail, state, handlers);
  renderOptionsBar(els.optionsBar, state, handlers);
  renderStatusBar(els.statusBar, state, handlers);
}

function renderPanels() {
  renderRightTabs(els.rightTabs, state, handlers);
  renderRightTabBody(els.rightTabBody, state, history, handlers);
  renderLayersPanel(els.layersPane, state, handlers);
}

function renderMobileDock() {
  const items = [
    { id: 'adjust', label: 'Adjust', icon: ICONS.sliders },
    { id: 'filters', label: 'Filters', icon: ICONS.sparkles },
    { id: 'bg', label: 'BG', icon: ICONS.wand },
    { id: 'more', label: 'Add', icon: ICONS.sticker },
    { id: 'layers', label: 'Layers', icon: ICONS.layers },
  ];
  els.mobileDock.innerHTML = items
    .map(
      (i) =>
        `<button class="mobile-dock-btn ${state.ui.mobileDrawerOpen && state.ui.mobileDrawerTab === i.id ? 'active' : ''}" type="button" data-mdock="${i.id}">${i.icon}<span>${i.label}</span></button>`
    )
    .join('');

  els.mobileDock.querySelectorAll('[data-mdock]').forEach((b) => {
    b.onclick = () => {
      const tab = b.dataset.mdock;
      if (state.ui.mobileDrawerOpen && state.ui.mobileDrawerTab === tab) {
        state.ui.mobileDrawerOpen = false;
      } else {
        state.ui.mobileDrawerOpen = true;
        state.ui.mobileDrawerTab = tab;
      }
      renderMobileDock();
      renderMobileDrawer();
    };
  });
}

function renderMobileDrawer() {
  if (!state.ui.mobileDrawerOpen) {
    els.mobileDrawer.classList.add('hidden');
    return;
  }
  const titles = { adjust: 'Adjust & Props', filters: 'Filters', bg: 'Background', more: 'Stickers & History', layers: 'Layers' };
  els.mobileDrawerTitle.textContent = titles[state.ui.mobileDrawerTab] || 'Panel';
  els.mobileDrawer.classList.remove('hidden');
  if (state.ui.mobileDrawerTab === 'adjust') renderAdjustPanel(els.mobileDrawerBody, state, handlers);
  else if (state.ui.mobileDrawerTab === 'filters') renderFiltersPanel(els.mobileDrawerBody, state, handlers);
  else if (state.ui.mobileDrawerTab === 'bg') renderBackgroundPanel(els.mobileDrawerBody, state, handlers);
  else if (state.ui.mobileDrawerTab === 'more') renderMorePanel(els.mobileDrawerBody, state, history, handlers);
  else renderLayersPanel(els.mobileDrawerBody, state, handlers);
}

els.mobileDrawerClose.onclick = () => {
  state.ui.mobileDrawerOpen = false;
  renderMobileDock();
  renderMobileDrawer();
};

function renderAll() {
  els.emptyState.classList.toggle('hidden', state.doc.hasContent);
  renderChrome();
  renderPanels();
  renderMobileDock();
  if (state.ui.mobileDrawerOpen) renderMobileDrawer();
  controller.render();
}

// Open primary photo
async function openPhotoFromData({ canvas, width, height, name }) {
  state.doc.name = name.replace(/\.[^.]+$/, '') || 'Photo';
  state.doc.width = width;
  state.doc.height = height;
  state.doc.hasContent = true;
  state.doc.background = {
    mode: 'transparent',
    color: '#131722',
    gradientId: 'studio-dark',
    imageCanvas: null,
    imageName: '',
  };
  const layer = createImageLayer({ name: state.doc.name, canvas, width, height, x: 0, y: 0, type: 'image' });
  state.doc.layers = [layer];
  state.doc.activeLayerId = layer.id;
  state.ui.tool = 'move';
  state.ui.cropRect = null;
  state.ui.compareOriginal = false;
  history.clear();
  commitHistory('Open photo');
  renderAll();
  controller.fitToViewport();
}

async function addImagesAsLayers(files) {
  if (!state.doc.hasContent && files.length) {
    const first = await loadImageFileToCanvas(files[0]);
    await openPhotoFromData(first);
    files = [...files].slice(1);
  }
  for (const file of files) {
    const { canvas, width, height, name } = await loadImageFileToCanvas(file);
    const scale = Math.min(1, (state.doc.width * 0.72) / width, (state.doc.height * 0.72) / height);
    const dw = width * scale;
    const dh = height * scale;
    const layer = createImageLayer({
      name: name.replace(/\.[^.]+$/, ''),
      canvas,
      width: dw,
      height: dh,
      x: (state.doc.width - dw) / 2,
      y: (state.doc.height - dh) / 2,
      type: 'image',
    });
    state.doc.layers.push(layer);
    state.doc.activeLayerId = layer.id;
  }
  if (files.length) {
    commitHistory(`Add ${files.length} image layer${files.length > 1 ? 's' : ''}`);
    renderAll();
    showToast(`Added ${files.length} layer${files.length > 1 ? 's' : ''}`, 'success');
  }
}

els.fileOpen.onchange = async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = await loadImageFileToCanvas(file);
    await openPhotoFromData(data);
    showToast(`Opened ${file.name}`, 'success');
  } catch {
    showToast('Could not open that image file.', 'warn');
  }
};

els.fileLayer.onchange = async (e) => {
  const files = [...(e.target.files || [])];
  e.target.value = '';
  if (!files.length) return;
  try {
    await addImagesAsLayers(files);
  } catch {
    showToast('Could not load image layer.', 'warn');
  }
};

els.fileBg.onchange = async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const { canvas, name } = await loadImageFileToCanvas(file);
    state.doc.background.mode = 'image';
    state.doc.background.imageCanvas = canvas;
    state.doc.background.imageName = name;
    commitHistory('Set background image');
    renderAll();
    showToast('Background image updated', 'success');
  } catch {
    showToast('Could not load background image.', 'warn');
  }
};

// Empty state buttons
document.getElementById('empty-open-btn').onclick = () => handlers.onOpen();
document.getElementById('empty-new-btn').onclick = () => handlers.onNew();
document.getElementById('empty-sample-btn').onclick = () => loadSamplePhoto();

// Drag & Drop files
let dragDepth = 0;
window.addEventListener('dragenter', (e) => {
  if (!e.dataTransfer?.types?.includes('Files')) return;
  e.preventDefault();
  dragDepth += 1;
  els.dropBanner.classList.remove('hidden');
});
window.addEventListener('dragover', (e) => {
  if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
});
window.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) els.dropBanner.classList.add('hidden');
});
window.addEventListener('drop', async (e) => {
  if (!e.dataTransfer?.files?.length) return;
  e.preventDefault();
  dragDepth = 0;
  els.dropBanner.classList.add('hidden');
  const images = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
  if (!images.length) return;
  try {
    if (!state.doc.hasContent) await openPhotoFromData(await loadImageFileToCanvas(images[0]));
    else await addImagesAsLayers(images);
  } catch {
    showToast('Failed to load dropped image.', 'warn');
  }
});

// Paste image from clipboard
window.addEventListener('paste', async (e) => {
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
  const items = [...(e.clipboardData?.items || [])];
  const imgItem = items.find((i) => i.type.startsWith('image/'));
  if (!imgItem) return;
  const file = imgItem.getAsFile();
  if (!file) return;
  try {
    await addImagesAsLayers([file]);
    showToast('Pasted image as layer', 'success');
  } catch {
    showToast('Could not paste image.', 'warn');
  }
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
    controller.spaceDown = true;
    controller.updateCursor();
  }
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

  const mod = e.ctrlKey || e.metaKey;
  const k = e.key.toLowerCase();

  if (mod && k === 'z') {
    e.preventDefault();
    if (e.shiftKey) handlers.onRedo();
    else handlers.onUndo();
    return;
  }
  if (mod && k === 'y') { e.preventDefault(); handlers.onRedo(); return; }
  if (mod && k === 'o') { e.preventDefault(); handlers.onOpen(); return; }
  if (mod && k === 's') { e.preventDefault(); handlers.onExport(); return; }
  if (mod && k === 'j') { e.preventDefault(); handlers.onDuplicateLayer(); return; }
  if (mod && k === 'e') { e.preventDefault(); handlers.onMergeDown(); return; }
  if (mod && k === '0') { e.preventDefault(); handlers.onZoomFit(); return; }
  if (mod && (k === '=' || k === '+')) { e.preventDefault(); handlers.onZoomStep(1.25); return; }
  if (mod && k === '-') { e.preventDefault(); handlers.onZoomStep(0.8); return; }

  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (state.doc.activeLayerId) {
      e.preventDefault();
      handlers.onDeleteLayer();
    }
    return;
  }
  if (e.key === 'Enter' && state.ui.tool === 'crop') {
    handlers.onCropApply();
    return;
  }
  if (e.key === 'Escape' && state.ui.tool === 'crop') {
    handlers.onCropCancel();
    return;
  }
  if (e.key === '?') { handlers.onShowShortcuts(); return; }

  const toolMap = {
    v: 'move', c: 'crop', w: 'wand', b: 'brush', e: 'eraser',
    g: 'fill', i: 'eyedropper', t: 'text', u: 'shape', s: 'sticker',
    h: 'hand', z: 'zoom',
  };
  if (k === 'x') handlers.onSwapColors();
  else if (toolMap[k]) handlers.onSelectTool(toolMap[k]);
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    controller.spaceDown = false;
    controller.updateCursor();
  }
});

window.addEventListener('resize', () => {
  if (state.doc.hasContent) controller.fitToViewport();
  renderMobileDock();
});

async function loadSamplePhoto() {
  try {
    const data = await loadImageUrlToCanvas('./sample-camera.jpg', 'Vintage Camera');
    await openPhotoFromData(data);
    controller.fitToViewport();
    renderTopbar(els.topbar, state, history, handlers);
    showToast('Sample studio photo loaded — try BG Remove or Filters!', 'success');
  } catch {
    renderAll();
  }
}

// Bootstrap with the studio camera sample photo ready to edit
renderAll();
loadSamplePhoto();
