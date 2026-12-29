import { ICONS } from './icons.js';
import { escapeAttr } from './toolbar.js';
import { CANVAS_PRESETS } from '../core/state.js';
import { EXPORT_FORMATS, encodeDocument, formatBytes, triggerDownload } from '../core/exporter.js';

function closeModal(root) {
  root.classList.add('hidden');
  root.innerHTML = '';
}

function mountModal(root, html) {
  root.innerHTML = `<div class="modal-card">${html}</div>`;
  root.classList.remove('hidden');
  root.onclick = (e) => {
    if (e.target === root) closeModal(root);
  };
  root.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.onclick = () => closeModal(root);
  });
}

export function openNewDocModal(root, onCreate) {
  let width = 1200;
  let height = 900;
  let bg = 'solid';

  mountModal(
    root,
    `
      <div class="modal-header">
        <h2>New Canvas</h2>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="modal-body">
        <div class="preset-grid">
          ${CANVAS_PRESETS.map(
            (p) => `
              <button class="preset-tile" type="button" data-preset-w="${p.width}" data-preset-h="${p.height}">
                <div><strong>${p.name}</strong><small>${p.width} × ${p.height} px</small></div>
                <span class="layer-tag">${p.ratio}</span>
              </button>
            `
          ).join('')}
        </div>
        <div class="grid-3">
          <div class="field-row">
            <span class="field-label">Width (px)</span>
            <input id="new-w" class="field-input mono" type="number" min="64" max="6000" value="${width}" />
          </div>
          <div class="field-row">
            <span class="field-label">Height (px)</span>
            <input id="new-h" class="field-input mono" type="number" min="64" max="6000" value="${height}" />
          </div>
          <div class="field-row">
            <span class="field-label">Background</span>
            <select id="new-bg" class="field-select">
              <option value="transparent">Transparent</option>
              <option value="white">White</option>
              <option value="dark" selected>Studio Dark</option>
            </select>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" type="button" data-close-modal>Cancel</button>
        <button id="new-create-btn" class="btn btn-primary" type="button">Create Canvas</button>
      </div>
    `
  );

  const wInput = root.querySelector('#new-w');
  const hInput = root.querySelector('#new-h');
  root.querySelectorAll('[data-preset-w]').forEach((tile) => {
    tile.onclick = () => {
      root.querySelectorAll('.preset-tile').forEach((t) => t.classList.remove('active'));
      tile.classList.add('active');
      wInput.value = tile.dataset.presetW;
      hInput.value = tile.dataset.presetH;
    };
  });

  root.querySelector('#new-create-btn').onclick = () => {
    width = Math.max(64, Math.min(6000, Number(wInput.value) || 1200));
    height = Math.max(64, Math.min(6000, Number(hInput.value) || 900));
    bg = root.querySelector('#new-bg').value;
    closeModal(root);
    onCreate({ width, height, bg });
  };
}

export function openResizeModal(root, doc, onApply) {
  const ratio = doc.width / Math.max(1, doc.height);
  let lock = true;

  mountModal(
    root,
    `
      <div class="modal-header">
        <h2>Resize Image / Canvas</h2>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="modal-body">
        <div class="grid-2">
          <div class="field-row">
            <span class="field-label">Width (px)</span>
            <input id="rsz-w" class="field-input mono" type="number" min="32" max="6000" value="${doc.width}" />
          </div>
          <div class="field-row">
            <span class="field-label">Height (px)</span>
            <input id="rsz-h" class="field-input mono" type="number" min="32" max="6000" value="${doc.height}" />
          </div>
        </div>
        <label class="field-label" style="display:flex;align-items:center;gap:6px;cursor:pointer;">
          <input id="rsz-lock" type="checkbox" checked /> Lock aspect ratio (${ratio.toFixed(2)}:1)
        </label>
        <div class="field-row">
          <span class="field-label">Mode</span>
          <select id="rsz-mode" class="field-select">
            <option value="scale" selected>Scale image &amp; all layers</option>
            <option value="canvas">Resize canvas bounds only (keep layer sizes)</option>
          </select>
        </div>
        <div class="grid-4">
          ${[0.5, 0.75, 1.5, 2]
            .map((m) => `<button class="btn btn-secondary btn-sm" type="button" data-rsz-mul="${m}">${m}×</button>`)
            .join('')}
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" type="button" data-close-modal>Cancel</button>
        <button id="rsz-apply" class="btn btn-primary" type="button">Apply Resize</button>
      </div>
    `
  );

  const wEl = root.querySelector('#rsz-w');
  const hEl = root.querySelector('#rsz-h');
  const lockEl = root.querySelector('#rsz-lock');
  lockEl.onchange = () => { lock = lockEl.checked; };
  wEl.oninput = () => {
    if (lock) hEl.value = Math.max(32, Math.round(Number(wEl.value) / ratio));
  };
  hEl.oninput = () => {
    if (lock) wEl.value = Math.max(32, Math.round(Number(hEl.value) * ratio));
  };
  root.querySelectorAll('[data-rsz-mul]').forEach((b) => {
    b.onclick = () => {
      const m = Number(b.dataset.rszMul);
      wEl.value = Math.max(32, Math.min(6000, Math.round(doc.width * m)));
      hEl.value = Math.max(32, Math.min(6000, Math.round(doc.height * m)));
    };
  });
  root.querySelector('#rsz-apply').onclick = () => {
    const nw = Math.max(32, Math.min(6000, Number(wEl.value) || doc.width));
    const nh = Math.max(32, Math.min(6000, Number(hEl.value) || doc.height));
    const mode = root.querySelector('#rsz-mode').value;
    closeModal(root);
    onApply({ width: nw, height: nh, scaleLayers: mode === 'scale' });
  };
}

export function openExportModal(root, doc, onExported) {
  let mimeType = 'image/png';
  let quality = 0.92;
  let scale = 1;
  let matteColor = '#ffffff';
  let lastBlob = null;
  let previewUrl = null;

  mountModal(
    root,
    `
      <div class="modal-header">
        <h2>Export Image</h2>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="modal-body">
        <div class="export-preview-box">
          <img id="exp-preview" alt="Export preview" />
        </div>

        <div class="format-cards">
          ${EXPORT_FORMATS.map(
            (f) => `
              <button class="format-card ${f.id === mimeType ? 'active' : ''}" type="button" data-exp-fmt="${f.id}">
                <strong>${f.label}</strong>
                <small>${f.desc}</small>
              </button>
            `
          ).join('')}
        </div>

        <div class="grid-2">
          <div class="field-row">
            <span class="field-label">Filename</span>
            <input id="exp-name" class="field-input" type="text" value="${escapeAttr(doc.name.replace(/\.[^.]+$/, ''))}" />
          </div>
          <div class="field-row">
            <span class="field-label">Scale</span>
            <select id="exp-scale" class="field-select">
              <option value="0.5">0.5× (${Math.round(doc.width * 0.5)} × ${Math.round(doc.height * 0.5)})</option>
              <option value="1" selected>1× (${doc.width} × ${doc.height})</option>
              <option value="2">2× (${doc.width * 2} × ${doc.height * 2})</option>
            </select>
          </div>
        </div>

        <div id="exp-quality-row" class="slider-item hidden">
          <div class="slider-head"><label>Quality</label><span class="slider-val" id="exp-qual-val">92%</span></div>
          <input id="exp-quality" type="range" min="15" max="100" value="92" />
        </div>

        <div id="exp-matte-row" class="field-row hidden" style="flex-direction:row;align-items:center;justify-content:space-between;">
          <span class="field-label">JPG Transparency Matte Color</span>
          <input id="exp-matte" type="color" class="color-swatch-input" style="width:42px;height:26px;" value="${matteColor}" />
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--text-secondary);">
          <span id="exp-dims" class="mono">${doc.width} × ${doc.height} px</span>
          <span id="exp-size" class="mono">Calculating…</span>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" type="button" data-close-modal>Cancel</button>
        <button id="exp-download" class="btn btn-primary" type="button">${ICONS.download} Download</button>
      </div>
    `
  );

  const previewImg = root.querySelector('#exp-preview');
  const sizeEl = root.querySelector('#exp-size');
  const dimsEl = root.querySelector('#exp-dims');
  const qualRow = root.querySelector('#exp-quality-row');
  const matteRow = root.querySelector('#exp-matte-row');

  async function refreshEstimate() {
    qualRow.classList.toggle('hidden', mimeType === 'image/png');
    matteRow.classList.toggle('hidden', mimeType !== 'image/jpeg');
    const tw = Math.max(1, Math.round(doc.width * scale));
    const th = Math.max(1, Math.round(doc.height * scale));
    dimsEl.textContent = `${tw} × ${th} px`;
    sizeEl.textContent = 'Encoding…';
    try {
      const result = await encodeDocument(doc, { mimeType, quality, width: tw, height: th, matteColor });
      lastBlob = result.blob;
      sizeEl.textContent = `Est. ${formatBytes(result.sizeBytes)}`;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(result.blob);
      previewImg.src = previewUrl;
    } catch {
      sizeEl.textContent = 'Preview unavailable';
    }
  }

  root.querySelectorAll('[data-exp-fmt]').forEach((card) => {
    card.onclick = () => {
      mimeType = card.dataset.expFmt;
      root.querySelectorAll('[data-exp-fmt]').forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
      refreshEstimate();
    };
  });

  root.querySelector('#exp-scale').onchange = (e) => {
    scale = Number(e.target.value);
    refreshEstimate();
  };

  root.querySelector('#exp-quality').oninput = (e) => {
    quality = Number(e.target.value) / 100;
    root.querySelector('#exp-qual-val').textContent = `${e.target.value}%`;
  };
  root.querySelector('#exp-quality').onchange = refreshEstimate;

  root.querySelector('#exp-matte').onchange = (e) => {
    matteColor = e.target.value;
    refreshEstimate();
  };

  root.querySelector('#exp-download').onclick = async () => {
    const ext = EXPORT_FORMATS.find((f) => f.id === mimeType)?.ext || 'png';
    const rawName = (root.querySelector('#exp-name').value || 'lumastudio').trim();
    const safeName = rawName.replace(/[\\/:*?"<>|]+/g, '-') || 'lumastudio';
    if (!lastBlob) await refreshEstimate();
    if (lastBlob) {
      triggerDownload(lastBlob, `${safeName}.${ext}`);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      closeModal(root);
      onExported(`${safeName}.${ext}`);
    }
  };

  refreshEstimate();
}

export function openShortcutsModal(root) {
  const shortcuts = [
    ['Move / Transform', 'V'],
    ['Crop Tool', 'C'],
    ['BG Eraser / Wand', 'W'],
    ['Brush Tool', 'B'],
    ['Eraser Tool', 'E'],
    ['Fill Bucket', 'G'],
    ['Eyedropper', 'I'],
    ['Text Tool', 'T'],
    ['Shape Tool', 'U'],
    ['Hand Pan', 'H / Space'],
    ['Zoom Tool', 'Z'],
    ['Undo', 'Ctrl + Z'],
    ['Redo', 'Ctrl + Shift + Z'],
    ['Duplicate Layer', 'Ctrl + J'],
    ['Merge Down', 'Ctrl + E'],
    ['Fit Canvas', 'Ctrl + 0'],
    ['Open Image', 'Ctrl + O'],
    ['Export Image', 'Ctrl + S'],
    ['Delete Layer', 'Delete'],
    ['Swap Colors', 'X'],
  ];

  mountModal(
    root,
    `
      <div class="modal-header">
        <h2>Keyboard Shortcuts</h2>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="modal-body">
        <div class="shortcut-grid">
          ${shortcuts
            .map(([label, key]) => `<div class="shortcut-row"><span>${label}</span><kbd>${key}</kbd></div>`)
            .join('')}
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary" type="button" data-close-modal>Done</button>
      </div>
    `
  );
}
