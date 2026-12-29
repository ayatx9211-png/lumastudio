import { ICONS } from './icons.js';
import { escapeHtml, escapeAttr } from './toolbar.js';
import { BLEND_MODES, BG_GRADIENTS, FONT_FAMILIES, SHAPE_KINDS } from '../core/state.js';
import { ADJUSTMENT_CONTROLS, FILTER_PRESETS, CREATIVE_EFFECTS, hasAnyAdjustment } from '../core/filters.js';
import { STICKERS, STICKER_CATEGORIES } from '../core/stickers.js';
import { renderLayerThumbnail, renderFilterPresetPreview } from '../core/renderer.js';

const SOLID_BG_SWATCHES = [
  '#ffffff', '#f1f5f9', '#cbd5e1', '#1e293b', '#0f172a', '#000000',
  '#ef4444', '#f97316', '#f59e0b', '#10b981', '#0ea5e9', '#3b82f6',
];

let selectedStickerCat = 'All';

export function renderRightTabs(el, state, handlers) {
  const tabs = [
    { id: 'adjust', label: 'Adjust' },
    { id: 'filters', label: 'Filters' },
    { id: 'bg', label: 'BG' },
    { id: 'more', label: 'More' },
  ];
  el.innerHTML = tabs
    .map(
      (t) =>
        `<button class="panel-tab ${state.ui.rightTab === t.id ? 'active' : ''}" type="button" role="tab" aria-selected="${state.ui.rightTab === t.id}" data-rtab="${t.id}">${t.label}</button>`
    )
    .join('');
  el.querySelectorAll('[data-rtab]').forEach((b) => {
    b.onclick = () => handlers.onRightTab(b.dataset.rtab);
  });
}

export function renderRightTabBody(el, state, history, handlers) {
  const tab = state.ui.rightTab;
  if (tab === 'adjust') renderAdjustPanel(el, state, handlers);
  else if (tab === 'filters') renderFiltersPanel(el, state, handlers);
  else if (tab === 'bg') renderBackgroundPanel(el, state, handlers);
  else renderMorePanel(el, state, history, handlers);
}

export function renderAdjustPanel(el, state, handlers) {
  const layer = state.doc.layers.find((l) => l.id === state.doc.activeLayerId);
  if (!layer) {
    el.innerHTML = `<div class="panel-section"><span class="field-label">Select a layer or open a photo to adjust color, tone, and sharpness.</span></div>`;
    return;
  }

  const adj = layer.adjustments;
  const hasAdj = hasAnyAdjustment(adj);

  let extraProps = '';
  if (layer.type === 'text') {
    extraProps = `
      <div class="panel-section" style="padding-bottom:10px;border-bottom:1px solid var(--border-subtle);">
        <div class="section-header"><span>Text Properties</span></div>
        <div class="field-row">
          <textarea id="prop-text-content" class="field-textarea" rows="2">${escapeHtml(layer.text)}</textarea>
        </div>
        <div class="grid-2">
          <div class="field-row">
            <span class="field-label">Font</span>
            <select id="prop-text-font" class="field-select">
              ${FONT_FAMILIES.map((f) => `<option value="${escapeAttr(f.id)}" ${layer.fontFamily === f.id ? 'selected' : ''}>${f.label}</option>`).join('')}
            </select>
          </div>
          <div class="field-row">
            <span class="field-label">Color</span>
            <input id="prop-text-color" type="color" class="color-swatch-input" style="width:100%;height:27px;" value="${layer.color}" />
          </div>
        </div>
        <div class="slider-item">
          <div class="slider-head"><label>Font Size</label><span class="slider-val" id="prop-text-size-val">${Math.round(layer.fontSize)}px</span></div>
          <input id="prop-text-size" type="range" min="12" max="240" value="${Math.round(layer.fontSize)}" />
        </div>
        <div class="grid-3">
          <button id="prop-text-bold" class="btn btn-sm ${layer.bold ? 'btn-primary' : 'btn-secondary'}" type="button">${ICONS.bold}</button>
          <button id="prop-text-italic" class="btn btn-sm ${layer.italic ? 'btn-primary' : 'btn-secondary'}" type="button">${ICONS.italic}</button>
          <button id="prop-text-underline" class="btn btn-sm ${layer.underline ? 'btn-primary' : 'btn-secondary'}" type="button">${ICONS.underline}</button>
        </div>
        <div class="grid-3">
          <button class="btn btn-sm ${layer.align === 'left' ? 'btn-primary' : 'btn-secondary'}" data-talign="left" type="button">Left</button>
          <button class="btn btn-sm ${layer.align === 'center' ? 'btn-primary' : 'btn-secondary'}" data-talign="center" type="button">Center</button>
          <button class="btn btn-sm ${layer.align === 'right' ? 'btn-primary' : 'btn-secondary'}" data-talign="right" type="button">Right</button>
        </div>
        <div class="grid-2">
          <div class="slider-item">
            <div class="slider-head"><label>Outline</label><span class="slider-val" id="prop-text-sw-val">${layer.strokeWidth || 0}px</span></div>
            <input id="prop-text-sw" type="range" min="0" max="16" value="${layer.strokeWidth || 0}" />
          </div>
          <div class="field-row">
            <span class="field-label">Outline Color</span>
            <input id="prop-text-sc" type="color" class="color-swatch-input" style="width:100%;height:24px;" value="${layer.strokeColor || '#000000'}" />
          </div>
        </div>
        <label class="field-label" style="display:flex;align-items:center;gap:6px;cursor:pointer;">
          <input id="prop-text-shadow" type="checkbox" ${layer.shadowEnabled ? 'checked' : ''} /> Drop Shadow
        </label>
      </div>
    `;
  } else if (layer.type === 'shape') {
    extraProps = `
      <div class="panel-section" style="padding-bottom:10px;border-bottom:1px solid var(--border-subtle);">
        <div class="section-header"><span>Shape Properties</span></div>
        <div class="field-row">
          <span class="field-label">Shape</span>
          <select id="prop-shape-kind" class="field-select">
            ${SHAPE_KINDS.map((s) => `<option value="${s.id}" ${layer.shapeKind === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}
          </select>
        </div>
        <div class="grid-2">
          <div class="field-row">
            <span class="field-label">Fill</span>
            <input id="prop-shape-fill" type="color" class="color-swatch-input" style="width:100%;height:27px;" value="${layer.fill || '#0ea5e9'}" />
          </div>
          <div class="field-row">
            <span class="field-label">Stroke</span>
            <input id="prop-shape-stroke" type="color" class="color-swatch-input" style="width:100%;height:27px;" value="${layer.stroke || '#ffffff'}" />
          </div>
        </div>
        <div class="slider-item">
          <div class="slider-head"><label>Stroke Width</label><span class="slider-val" id="prop-shape-sw-val">${layer.strokeWidth || 0}px</span></div>
          <input id="prop-shape-sw" type="range" min="0" max="40" value="${layer.strokeWidth || 0}" />
        </div>
        ${
          layer.shapeKind === 'rounded'
            ? `<div class="slider-item">
                <div class="slider-head"><label>Corner Radius</label><span class="slider-val" id="prop-shape-rad-val">${layer.cornerRadius ?? 20}px</span></div>
                <input id="prop-shape-rad" type="range" min="0" max="120" value="${layer.cornerRadius ?? 20}" />
              </div>`
            : ''
        }
      </div>
    `;
  }

  el.innerHTML = `
    ${extraProps}
    <div class="panel-section">
      <div class="section-header">
        <span>Light &amp; Color</span>
        <div style="display:flex;gap:4px;">
          <button id="btn-auto-enhance" class="btn btn-secondary btn-sm" type="button" style="padding:2px 6px;font-size:10px;">Auto</button>
          <button id="btn-reset-adj" class="btn btn-ghost btn-sm" type="button" style="padding:2px 6px;font-size:10px;" ${hasAdj ? '' : 'disabled'}>Reset</button>
        </div>
      </div>
      ${ADJUSTMENT_CONTROLS.map(
        (c) => `
          <div class="slider-item">
            <div class="slider-head">
              <label data-reset-key="${c.key}" title="Double-click to reset">${c.label}</label>
              <span class="slider-val" id="adj-val-${c.key}">${adj[c.key] || 0}${c.unit}</span>
            </div>
            <input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${adj[c.key] || 0}" data-adj="${c.key}" />
          </div>
        `
      ).join('')}
    </div>
  `;

  el.querySelector('#btn-auto-enhance')?.addEventListener('click', () => handlers.onCreativeEffect('auto-enhance'));
  el.querySelector('#btn-reset-adj')?.addEventListener('click', handlers.onResetAdjustments);

  el.querySelectorAll('[data-adj]').forEach((input) => {
    const key = input.dataset.adj;
    const ctrl = ADJUSTMENT_CONTROLS.find((c) => c.key === key);
    const valEl = el.querySelector(`#adj-val-${key}`);
    input.oninput = () => {
      const val = Number(input.value);
      if (valEl) valEl.textContent = `${val}${ctrl.unit}`;
      handlers.onAdjustmentInput(key, val);
    };
    input.onchange = () => handlers.onAdjustmentCommit(ctrl.label);
  });

  el.querySelectorAll('[data-reset-key]').forEach((lbl) => {
    lbl.ondblclick = () => {
      handlers.onAdjustmentInput(lbl.dataset.resetKey, 0);
      handlers.onAdjustmentCommit(`Reset ${lbl.textContent}`);
    };
  });

  // Text properties binding
  if (layer.type === 'text') {
    const bindText = (sel, evt, fn) => el.querySelector(sel)?.addEventListener(evt, fn);
    bindText('#prop-text-content', 'input', (e) => handlers.onTextProp('text', e.target.value, false));
    bindText('#prop-text-content', 'change', () => handlers.onCommitHistory('Update text'));
    bindText('#prop-text-font', 'change', (e) => handlers.onTextProp('fontFamily', e.target.value, true));
    bindText('#prop-text-color', 'input', (e) => handlers.onTextProp('color', e.target.value, false));
    bindText('#prop-text-color', 'change', () => handlers.onCommitHistory('Text color'));
    bindText('#prop-text-size', 'input', (e) => {
      const v = Number(e.target.value);
      const valEl = el.querySelector('#prop-text-size-val');
      if (valEl) valEl.textContent = `${v}px`;
      handlers.onTextProp('fontSize', v, false);
    });
    bindText('#prop-text-size', 'change', () => handlers.onCommitHistory('Text size'));
    bindText('#prop-text-bold', 'click', () => handlers.onTextProp('bold', !layer.bold, true));
    bindText('#prop-text-italic', 'click', () => handlers.onTextProp('italic', !layer.italic, true));
    bindText('#prop-text-underline', 'click', () => handlers.onTextProp('underline', !layer.underline, true));
    el.querySelectorAll('[data-talign]').forEach((b) => {
      b.onclick = () => handlers.onTextProp('align', b.dataset.talign, true);
    });
    bindText('#prop-text-sw', 'input', (e) => {
      const v = Number(e.target.value);
      const valEl = el.querySelector('#prop-text-sw-val');
      if (valEl) valEl.textContent = `${v}px`;
      handlers.onTextProp('strokeWidth', v, false);
    });
    bindText('#prop-text-sw', 'change', () => handlers.onCommitHistory('Text outline'));
    bindText('#prop-text-sc', 'input', (e) => handlers.onTextProp('strokeColor', e.target.value, false));
    bindText('#prop-text-shadow', 'change', (e) => handlers.onTextProp('shadowEnabled', e.target.checked, true));
  }

  // Shape properties binding
  if (layer.type === 'shape') {
    const bindShape = (sel, evt, fn) => el.querySelector(sel)?.addEventListener(evt, fn);
    bindShape('#prop-shape-kind', 'change', (e) => handlers.onShapeProp('shapeKind', e.target.value, true));
    bindShape('#prop-shape-fill', 'input', (e) => handlers.onShapeProp('fill', e.target.value, false));
    bindShape('#prop-shape-fill', 'change', () => handlers.onCommitHistory('Shape fill'));
    bindShape('#prop-shape-stroke', 'input', (e) => handlers.onShapeProp('stroke', e.target.value, false));
    bindShape('#prop-shape-stroke', 'change', () => handlers.onCommitHistory('Shape stroke'));
    bindShape('#prop-shape-sw', 'input', (e) => {
      const v = Number(e.target.value);
      const valEl = el.querySelector('#prop-shape-sw-val');
      if (valEl) valEl.textContent = `${v}px`;
      handlers.onShapeProp('strokeWidth', v, false);
    });
    bindShape('#prop-shape-sw', 'change', () => handlers.onCommitHistory('Shape stroke width'));
    bindShape('#prop-shape-rad', 'input', (e) => {
      const v = Number(e.target.value);
      const valEl = el.querySelector('#prop-shape-rad-val');
      if (valEl) valEl.textContent = `${v}px`;
      handlers.onShapeProp('cornerRadius', v, false);
    });
    bindShape('#prop-shape-rad', 'change', () => handlers.onCommitHistory('Corner radius'));
  }
}

export function renderFiltersPanel(el, state, handlers) {
  const layer = state.doc.layers.find((l) => l.id === state.doc.activeLayerId);
  if (!layer) {
    el.innerHTML = `<div class="panel-section"><span class="field-label">Select a layer to apply filter presets or effects.</span></div>`;
    return;
  }

  el.innerHTML = `
    <div class="panel-section">
      <div class="section-header"><span>Filter Presets</span></div>
      <div class="filter-grid" id="filter-preset-grid">
        ${FILTER_PRESETS.map(
          (p) => `
            <button class="filter-card ${layer.adjustments.preset === p.id ? 'active' : ''}" type="button" data-preset="${p.id}">
              <div class="filter-thumb-slot" data-thumb-preset="${p.id}"></div>
              <span>${p.name}</span>
            </button>
          `
        ).join('')}
      </div>
    </div>
    <div class="panel-section">
      <div class="section-header"><span>Creative Effects</span></div>
      <div class="effect-list">
        ${CREATIVE_EFFECTS.map(
          (ef) => `
            <button class="effect-btn" type="button" data-effect="${ef.id}">
              <div>
                <strong>${ef.name}</strong>
                <small>${ef.desc}</small>
              </div>
              ${ICONS.sparkles}
            </button>
          `
        ).join('')}
      </div>
    </div>
  `;

  el.querySelectorAll('[data-thumb-preset]').forEach((slot) => {
    const thumb = renderFilterPresetPreview(layer, slot.dataset.thumbPreset, 112, 68);
    slot.appendChild(thumb);
  });

  el.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.onclick = () => handlers.onApplyPreset(btn.dataset.preset);
  });

  el.querySelectorAll('[data-effect]').forEach((btn) => {
    btn.onclick = () => handlers.onCreativeEffect(btn.dataset.effect);
  });
}

export function renderBackgroundPanel(el, state, handlers) {
  const layer = state.doc.layers.find((l) => l.id === state.doc.activeLayerId);
  const bg = state.doc.background;
  const opts = state.toolOptions;

  el.innerHTML = `
    <div class="panel-section">
      <div class="section-header"><span>Remove Background</span></div>
      <button id="bg-auto-remove" class="btn btn-primary btn-block" type="button" ${layer?.canvas ? '' : 'disabled'}>
        ${ICONS.sparkles}<span>One-Click Remove BG</span>
      </button>
      <div class="slider-item">
        <div class="slider-head"><label>Tolerance</label><span class="slider-val" id="bg-tol-val">${opts.wandTolerance}</span></div>
        <input id="bg-tol" type="range" min="4" max="120" value="${opts.wandTolerance}" />
      </div>
      <div class="slider-item">
        <div class="slider-head"><label>Edge Feather</label><span class="slider-val" id="bg-feather-val">${opts.wandFeather}</span></div>
        <input id="bg-feather" type="range" min="0" max="60" value="${opts.wandFeather}" />
      </div>
      <div class="grid-2">
        <button id="bg-click-erase" class="btn btn-secondary btn-sm" type="button">Pick Color</button>
        <button id="bg-restore-brush" class="btn btn-secondary btn-sm" type="button" ${layer?.originalCanvas ? '' : 'disabled'}>Restore Brush</button>
      </div>
      <button id="bg-restore-all" class="btn btn-ghost btn-sm btn-block" type="button" ${layer?.originalCanvas ? '' : 'disabled'}>Restore Original Image</button>
      <label class="field-label" style="display:flex;align-items:center;gap:6px;cursor:pointer;">
        <input id="bg-contig" type="checkbox" ${opts.wandContiguous ? 'checked' : ''} /> Edge-connected only (Contiguous)
      </label>
    </div>

    <div class="panel-section" style="padding-top:10px;border-top:1px solid var(--border-subtle);">
      <div class="section-header"><span>Replace Background</span></div>
      <div class="bg-mode-tabs">
        ${[
          ['transparent', 'None'],
          ['solid', 'Color'],
          ['gradient', 'Grad'],
          ['image', 'Image'],
        ]
          .map(
            ([m, l]) =>
              `<button class="bg-mode-tab ${bg.mode === m ? 'active' : ''}" type="button" data-bg-mode="${m}">${l}</button>`
          )
          .join('')}
      </div>

      ${
        bg.mode === 'solid'
          ? `
            <div style="display:flex;align-items:center;gap:8px;">
              <input id="bg-solid-picker" type="color" class="color-swatch-input" style="width:42px;height:28px;" value="${bg.color}" />
              <span class="mono" style="font-size:11px;color:var(--text-secondary);">${bg.color}</span>
            </div>
            <div class="swatch-grid">
              ${SOLID_BG_SWATCHES.map(
                (c) => `<button class="preset-swatch" type="button" style="background:${c};" data-bg-swatch="${c}" title="${c}"></button>`
              ).join('')}
            </div>
          `
          : bg.mode === 'gradient'
            ? `
              <div class="grad-grid">
                ${BG_GRADIENTS.map(
                  (g) =>
                    `<button class="grad-swatch ${bg.gradientId === g.id ? 'active' : ''}" type="button" data-bg-grad="${g.id}" title="${g.name}" style="background:linear-gradient(${g.angle}deg, ${g.colors[0]}, ${g.colors[1]});"></button>`
                ).join('')}
              </div>
            `
            : bg.mode === 'image'
              ? `
                <button id="bg-upload-img" class="btn btn-secondary btn-sm btn-block" type="button">${ICONS.upload} Choose Background Image</button>
                ${bg.imageName ? `<span class="field-label">Active: ${escapeHtml(bg.imageName)}</span>` : ''}
              `
              : `<span class="field-label">Transparent background — export as PNG or WebP to preserve alpha.</span>`
      }
    </div>
  `;

  el.querySelector('#bg-auto-remove')?.addEventListener('click', handlers.onAutoRemoveBg);
  el.querySelector('#bg-click-erase')?.addEventListener('click', () => {
    state.toolOptions.wandMode = 'erase';
    handlers.onSelectTool('wand');
  });
  el.querySelector('#bg-restore-brush')?.addEventListener('click', () => {
    state.toolOptions.wandMode = 'restore';
    handlers.onSelectTool('wand');
  });
  el.querySelector('#bg-restore-all')?.addEventListener('click', handlers.onRestoreOriginal);
  el.querySelector('#bg-tol')?.addEventListener('input', (e) => {
    opts.wandTolerance = Number(e.target.value);
    el.querySelector('#bg-tol-val').textContent = opts.wandTolerance;
  });
  el.querySelector('#bg-feather')?.addEventListener('input', (e) => {
    opts.wandFeather = Number(e.target.value);
    el.querySelector('#bg-feather-val').textContent = opts.wandFeather;
  });
  el.querySelector('#bg-contig')?.addEventListener('change', (e) => {
    opts.wandContiguous = e.target.checked;
  });

  el.querySelectorAll('[data-bg-mode]').forEach((btn) => {
    btn.onclick = () => handlers.onSetBgMode(btn.dataset.bgMode);
  });
  el.querySelector('#bg-solid-picker')?.addEventListener('input', (e) => handlers.onSetBgColor(e.target.value, false));
  el.querySelector('#bg-solid-picker')?.addEventListener('change', () => handlers.onCommitHistory('Change background'));
  el.querySelectorAll('[data-bg-swatch]').forEach((b) => {
    b.onclick = () => handlers.onSetBgColor(b.dataset.bgSwatch, true);
  });
  el.querySelectorAll('[data-bg-grad]').forEach((b) => {
    b.onclick = () => handlers.onSetBgGradient(b.dataset.bgGrad);
  });
  el.querySelector('#bg-upload-img')?.addEventListener('click', handlers.onUploadBgImage);
}

export function renderMorePanel(el, state, history, handlers) {
  const filteredStickers =
    selectedStickerCat === 'All'
      ? STICKERS
      : STICKERS.filter((s) => s.category === selectedStickerCat);

  el.innerHTML = `
    <div class="panel-section">
      <div class="section-header"><span>Quick Add</span></div>
      <div class="grid-2">
        <button id="more-add-text" class="btn btn-secondary btn-sm" type="button">${ICONS.text} Text</button>
        <button id="more-add-shape" class="btn btn-secondary btn-sm" type="button">${ICONS.shapes} Shape</button>
      </div>
    </div>

    <div class="panel-section">
      <div class="section-header"><span>Stickers</span></div>
      <div class="sticker-cats">
        ${STICKER_CATEGORIES.map(
          (cat) => `<button class="sticker-cat ${selectedStickerCat === cat ? 'active' : ''}" type="button" data-scat="${cat}">${cat}</button>`
        ).join('')}
      </div>
      <div class="sticker-grid">
        ${filteredStickers
          .map(
            (s) => `
              <button class="sticker-tile" type="button" data-sticker="${s.id}" title="${s.name}">
                <img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(s.svg)}" alt="${escapeAttr(s.name)}" />
              </button>
            `
          )
          .join('')}
      </div>
    </div>

    <div class="panel-section" style="padding-top:10px;border-top:1px solid var(--border-subtle);">
      <div class="section-header">
        <span>History</span>
        <span class="mono" style="font-size:10px;">${history.entries.length}</span>
      </div>
      <div class="history-list">
        ${history.entries
          .map(
            (entry, idx) => `
              <button
                class="history-item ${idx === history.index ? 'active' : idx > history.index ? 'future' : ''}"
                type="button"
                data-hidx="${idx}"
              >
                <span>${escapeHtml(entry.label)}</span>
                <span class="history-step">#${idx + 1}</span>
              </button>
            `
          )
          .reverse()
          .join('')}
      </div>
    </div>
  `;

  el.querySelector('#more-add-text')?.addEventListener('click', () => handlers.onAddText());
  el.querySelector('#more-add-shape')?.addEventListener('click', () => handlers.onAddShape());
  el.querySelectorAll('[data-scat]').forEach((b) => {
    b.onclick = () => {
      selectedStickerCat = b.dataset.scat;
      renderMorePanel(el, state, history, handlers);
    };
  });
  el.querySelectorAll('[data-sticker]').forEach((b) => {
    b.onclick = () => handlers.onAddSticker(b.dataset.sticker);
  });
  el.querySelectorAll('[data-hidx]').forEach((b) => {
    b.onclick = () => handlers.onJumpHistory(Number(b.dataset.hidx));
  });
}

export function renderLayersPanel(el, state, handlers) {
  const active = state.doc.layers.find((l) => l.id === state.doc.activeLayerId) || null;
  const displayLayers = [...state.doc.layers].reverse();

  el.innerHTML = `
    <div class="layers-header">
      <span>Layers (${state.doc.layers.length})</span>
      <button id="lyr-add-btn" class="icon-btn" type="button" style="width:22px;height:22px;" title="New blank layer">${ICONS.plus}</button>
    </div>
    <div class="layers-controls">
      <select id="lyr-blend" class="field-select" aria-label="Blend mode" ${active ? '' : 'disabled'}>
        ${BLEND_MODES.map(
          (m) => `<option value="${m.id}" ${active?.blendMode === m.id ? 'selected' : ''}>${m.label}</option>`
        ).join('')}
      </select>
      <div style="display:flex;align-items:center;gap:6px;">
        <input id="lyr-opacity" type="range" min="0" max="100" value="${active ? Math.round((active.opacity ?? 1) * 100) : 100}" style="flex:1;" ${active ? '' : 'disabled'} />
        <span id="lyr-opacity-val" class="slider-val" style="min-width:28px;text-align:right;">${active ? Math.round((active.opacity ?? 1) * 100) : 100}%</span>
      </div>
    </div>
    <div class="layers-list" id="layers-list">
      ${
        displayLayers.length
          ? displayLayers
              .map(
                (l) => `
                  <div class="layer-row ${l.id === state.doc.activeLayerId ? 'active' : ''}" draggable="true" data-layer-id="${l.id}">
                    <div class="layer-thumb" data-lthumb="${l.id}"></div>
                    <div class="layer-meta">
                      <span class="layer-name" title="Double-click to rename">${escapeHtml(l.name)}</span>
                      <div class="layer-sub">
                        <span class="layer-tag">${l.type}</span>
                        <span>${Math.round((l.opacity ?? 1) * 100)}%</span>
                      </div>
                    </div>
                    <div class="layer-actions-inline">
                      <button class="icon-btn" type="button" data-lvis="${l.id}" title="${l.visible ? 'Hide' : 'Show'} layer">${l.visible ? ICONS.eye : ICONS.eyeOff}</button>
                      <button class="icon-btn" type="button" data-llock="${l.id}" title="${l.locked ? 'Unlock' : 'Lock'} layer">${l.locked ? ICONS.lock : ICONS.unlock}</button>
                    </div>
                  </div>
                `
              )
              .join('')
          : `<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:11.5px;">No layers yet. Open a photo or add text, shapes, or stickers.</div>`
      }
    </div>
    <div class="layers-footer">
      <div class="layers-footer-left">
        <button id="lyr-up" class="icon-btn" type="button" title="Move layer up" ${active ? '' : 'disabled'}>${ICONS.arrowUp}</button>
        <button id="lyr-down" class="icon-btn" type="button" title="Move layer down" ${active ? '' : 'disabled'}>${ICONS.arrowDown}</button>
        <button id="lyr-dup" class="icon-btn" type="button" title="Duplicate layer (Ctrl+J)" ${active ? '' : 'disabled'}>${ICONS.copy}</button>
        <button id="lyr-merge" class="icon-btn" type="button" title="Merge down (Ctrl+E)" ${active ? '' : 'disabled'}>${ICONS.merge}</button>
        <button id="lyr-flatten" class="icon-btn" type="button" title="Flatten all layers" ${state.doc.layers.length > 1 ? '' : 'disabled'}>${ICONS.flatten}</button>
      </div>
      <div class="layers-footer-right">
        <button id="lyr-del" class="icon-btn" type="button" title="Delete layer (Del)" ${active ? '' : 'disabled'}>${ICONS.trash}</button>
      </div>
    </div>
  `;

  el.querySelectorAll('[data-lthumb]').forEach((slot) => {
    const layer = state.doc.layers.find((l) => l.id === slot.dataset.lthumb);
    if (layer) slot.appendChild(renderLayerThumbnail(layer, 40));
  });

  el.querySelector('#lyr-add-btn')?.addEventListener('click', handlers.onNewBlankLayer);
  el.querySelector('#lyr-blend')?.addEventListener('change', (e) => handlers.onLayerBlend(e.target.value));
  const op = el.querySelector('#lyr-opacity');
  if (op) {
    op.oninput = () => {
      const v = Number(op.value);
      el.querySelector('#lyr-opacity-val').textContent = `${v}%`;
      handlers.onLayerOpacity(v / 100, false);
    };
    op.onchange = () => handlers.onCommitHistory('Layer opacity');
  }

  el.querySelector('#lyr-up')?.addEventListener('click', () => handlers.onMoveLayerOrder(1));
  el.querySelector('#lyr-down')?.addEventListener('click', () => handlers.onMoveLayerOrder(-1));
  el.querySelector('#lyr-dup')?.addEventListener('click', handlers.onDuplicateLayer);
  el.querySelector('#lyr-merge')?.addEventListener('click', handlers.onMergeDown);
  el.querySelector('#lyr-flatten')?.addEventListener('click', handlers.onFlatten);
  el.querySelector('#lyr-del')?.addEventListener('click', handlers.onDeleteLayer);

  let dragSourceId = null;
  el.querySelectorAll('.layer-row').forEach((row) => {
    const id = row.dataset.layerId;
    row.onclick = (e) => {
      if (e.target.closest('[data-lvis]') || e.target.closest('[data-llock]')) return;
      handlers.onSelectLayer(id);
    };
    row.ondblclick = (e) => {
      if (e.target.closest('button')) return;
      const layer = state.doc.layers.find((l) => l.id === id);
      if (!layer) return;
      const next = window.prompt('Rename layer:', layer.name);
      if (next && next.trim()) handlers.onRenameLayer(id, next.trim());
    };
    row.addEventListener('dragstart', (e) => {
      dragSourceId = id;
      e.dataTransfer.effectAllowed = 'move';
    });
    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      row.classList.add('drag-over');
    });
    row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
    row.addEventListener('drop', (e) => {
      e.preventDefault();
      row.classList.remove('drag-over');
      if (dragSourceId && dragSourceId !== id) {
        handlers.onReorderLayers(dragSourceId, id);
      }
      dragSourceId = null;
    });
  });

  el.querySelectorAll('[data-lvis]').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      handlers.onToggleLayerVis(b.dataset.lvis);
    };
  });
  el.querySelectorAll('[data-llock]').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      handlers.onToggleLayerLock(b.dataset.llock);
    };
  });
}
