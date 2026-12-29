const MAX_HISTORY = 40;

function cloneMeta(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function snapshotLayer(layer) {
  const { canvas, originalCanvas, _filteredCanvas, _filterKey, ...rest } = layer;
  return {
    meta: cloneMeta(rest),
    canvasRef: canvas || null,
    originalCanvasRef: originalCanvas || null,
  };
}

function restoreLayer(snap) {
  const layer = cloneMeta(snap.meta);
  if (snap.canvasRef) layer.canvas = snap.canvasRef;
  if (snap.originalCanvasRef) layer.originalCanvas = snap.originalCanvasRef;
  return layer;
}

export class HistoryManager {
  constructor() {
    this.entries = [];
    this.index = -1;
  }

  clear() {
    this.entries = [];
    this.index = -1;
  }

  snapshotDoc(doc, label) {
    const bg = {
      mode: doc.background.mode,
      color: doc.background.color,
      gradientId: doc.background.gradientId,
      imageName: doc.background.imageName,
      imageCanvasRef: doc.background.imageCanvas || null,
    };
    return {
      label,
      timestamp: Date.now(),
      docName: doc.name,
      width: doc.width,
      height: doc.height,
      hasContent: doc.hasContent,
      activeLayerId: doc.activeLayerId,
      background: bg,
      layers: doc.layers.map(snapshotLayer),
    };
  }

  push(doc, label) {
    if (this.index < this.entries.length - 1) {
      this.entries = this.entries.slice(0, this.index + 1);
    }
    this.entries.push(this.snapshotDoc(doc, label));
    if (this.entries.length > MAX_HISTORY) {
      this.entries.shift();
    } else {
      this.index += 1;
    }
    this.index = this.entries.length - 1;
  }

  replaceCurrent(doc, label) {
    if (this.index < 0) {
      this.push(doc, label);
      return;
    }
    this.entries[this.index] = this.snapshotDoc(doc, label || this.entries[this.index].label);
  }

  canUndo() {
    return this.index > 0;
  }

  canRedo() {
    return this.index < this.entries.length - 1;
  }

  applyEntry(doc, targetIndex) {
    if (targetIndex < 0 || targetIndex >= this.entries.length) return false;
    const entry = this.entries[targetIndex];
    this.index = targetIndex;
    doc.name = entry.docName;
    doc.width = entry.width;
    doc.height = entry.height;
    doc.hasContent = entry.hasContent;
    doc.activeLayerId = entry.activeLayerId;
    doc.background = {
      mode: entry.background.mode,
      color: entry.background.color,
      gradientId: entry.background.gradientId,
      imageName: entry.background.imageName,
      imageCanvas: entry.background.imageCanvasRef || null,
    };
    doc.layers = entry.layers.map(restoreLayer);
    return true;
  }

  undo(doc) {
    if (!this.canUndo()) return null;
    const nextIdx = this.index - 1;
    this.applyEntry(doc, nextIdx);
    return this.entries[nextIdx]?.label || 'Undo';
  }

  redo(doc) {
    if (!this.canRedo()) return null;
    const nextIdx = this.index + 1;
    this.applyEntry(doc, nextIdx);
    return this.entries[nextIdx]?.label || 'Redo';
  }

  jumpTo(doc, idx) {
    if (!this.applyEntry(doc, idx)) return null;
    return this.entries[idx]?.label || 'State';
  }
}
