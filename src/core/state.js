export const BLEND_MODES = [
  { id: 'source-over', label: 'Normal' },
  { id: 'multiply', label: 'Multiply' },
  { id: 'screen', label: 'Screen' },
  { id: 'overlay', label: 'Overlay' },
  { id: 'darken', label: 'Darken' },
  { id: 'lighten', label: 'Lighten' },
  { id: 'color-dodge', label: 'Color Dodge' },
  { id: 'color-burn', label: 'Color Burn' },
  { id: 'hard-light', label: 'Hard Light' },
  { id: 'soft-light', label: 'Soft Light' },
  { id: 'difference', label: 'Difference' },
  { id: 'exclusion', label: 'Exclusion' },
  { id: 'hue', label: 'Hue' },
  { id: 'saturation', label: 'Saturation' },
  { id: 'color', label: 'Color' },
  { id: 'luminosity', label: 'Luminosity' },
];

export const CANVAS_PRESETS = [
  { id: 'ig-post', name: 'Instagram Post', width: 1080, height: 1080, ratio: '1:1' },
  { id: 'ig-portrait', name: 'Portrait Social', width: 1080, height: 1350, ratio: '4:5' },
  { id: 'ig-story', name: 'Story / Reel', width: 1080, height: 1920, ratio: '9:16' },
  { id: 'yt-thumb', name: 'YouTube Thumbnail', width: 1280, height: 720, ratio: '16:9' },
  { id: 'hd', name: 'Full HD Canvas', width: 1920, height: 1080, ratio: '16:9' },
  { id: 'photo-43', name: 'Classic Photo', width: 1200, height: 900, ratio: '4:3' },
  { id: 'twitter-hdr', name: 'Header Banner', width: 1500, height: 500, ratio: '3:1' },
  { id: 'a4', name: 'Print Poster', width: 1240, height: 1754, ratio: 'A4' },
];

export const FONT_FAMILIES = [
  { id: 'Inter, system-ui, sans-serif', label: 'Inter' },
  { id: "'Space Grotesk', system-ui, sans-serif", label: 'Space Grotesk' },
  { id: 'Montserrat, system-ui, sans-serif', label: 'Montserrat' },
  { id: "'Bebas Neue', Impact, sans-serif", label: 'Bebas Neue' },
  { id: "'Playfair Display', Georgia, serif", label: 'Playfair Display' },
  { id: 'Pacifico, cursive', label: 'Pacifico' },
  { id: "'JetBrains Mono', monospace", label: 'JetBrains Mono' },
  { id: 'Georgia, serif', label: 'Georgia' },
  { id: 'Arial, Helvetica, sans-serif', label: 'Arial' },
  { id: 'Impact, Charcoal, sans-serif', label: 'Impact' },
];

export const BG_GRADIENTS = [
  { id: 'studio-dark', name: 'Studio Dark', colors: ['#232834', '#0f1116'], angle: 160 },
  { id: 'clean-slate', name: 'Clean Slate', colors: ['#f1f5f9', '#cbd5e1'], angle: 180 },
  { id: 'sunset', name: 'Warm Sunset', colors: ['#ff7e5f', '#feb47b'], angle: 135 },
  { id: 'ocean', name: 'Ocean Breeze', colors: ['#0ea5e9', '#1e3a8a'], angle: 145 },
  { id: 'emerald', name: 'Fresh Mint', colors: ['#10b981', '#064e3b'], angle: 150 },
  { id: 'sand', name: 'Warm Sand', colors: ['#f5e6ca', '#d6b98c'], angle: 135 },
  { id: 'coral', name: 'Coral Sky', colors: ['#fb7185', '#f59e0b'], angle: 120 },
  { id: 'midnight', name: 'Deep Harbor', colors: ['#0f172a', '#164e63'], angle: 135 },
];

export const SHAPE_KINDS = [
  { id: 'rect', label: 'Rectangle' },
  { id: 'rounded', label: 'Rounded Box' },
  { id: 'circle', label: 'Circle / Oval' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'star', label: 'Star' },
  { id: 'pentagon', label: 'Pentagon' },
  { id: 'hexagon', label: 'Hexagon' },
  { id: 'arrow', label: 'Arrow' },
  { id: 'heart', label: 'Heart' },
  { id: 'line', label: 'Line' },
];

export function createDefaultAdjustments() {
  return {
    brightness: 0,
    contrast: 0,
    saturation: 0,
    exposure: 0,
    temperature: 0,
    tint: 0,
    hue: 0,
    sharpness: 0,
    blur: 0,
    vignette: 0,
    grain: 0,
    sepia: 0,
    grayscale: 0,
    invert: 0,
    preset: 'original',
  };
}

let layerSeq = 1;
export function nextLayerId(prefix = 'layer') {
  layerSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${layerSeq}`;
}

export function createRasterCanvas(width, height) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(width));
  c.height = Math.max(1, Math.round(height));
  return c;
}

export function cloneCanvas(source) {
  if (!source) return null;
  const c = document.createElement('canvas');
  c.width = source.width;
  c.height = source.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(source, 0, 0);
  return c;
}

export function createImageLayer({ name, canvas, width, height, x = 0, y = 0, type = 'image' }) {
  const w = width ?? canvas.width;
  const h = height ?? canvas.height;
  return {
    id: nextLayerId(type),
    name: name || 'Image Layer',
    type,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    x,
    y,
    width: w,
    height: h,
    rotation: 0,
    flipX: false,
    flipY: false,
    canvas,
    originalCanvas: cloneCanvas(canvas),
    canvasVersion: 1,
    adjustments: createDefaultAdjustments(),
  };
}

export function createBlankLayer(docWidth, docHeight, name = 'Layer') {
  const canvas = createRasterCanvas(docWidth, docHeight);
  return {
    id: nextLayerId('raster'),
    name,
    type: 'raster',
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    x: 0,
    y: 0,
    width: docWidth,
    height: docHeight,
    rotation: 0,
    flipX: false,
    flipY: false,
    canvas,
    originalCanvas: cloneCanvas(canvas),
    canvasVersion: 1,
    adjustments: createDefaultAdjustments(),
  };
}

export function createTextLayer({
  text = 'Your Headline',
  x = 120,
  y = 120,
  fontSize = 64,
  fontFamily = 'Inter, system-ui, sans-serif',
  color = '#ffffff',
  bold = true,
  italic = false,
  underline = false,
  align = 'center',
  letterSpacing = 0,
  lineHeight = 1.15,
  strokeColor = '#000000',
  strokeWidth = 0,
  shadowEnabled = true,
  shadowColor = 'rgba(0,0,0,0.45)',
  shadowBlur = 12,
  shadowOffsetY = 4,
  name = null,
}) {
  return {
    id: nextLayerId('text'),
    name: name || (text.slice(0, 20) || 'Text Layer'),
    type: 'text',
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    x,
    y,
    width: Math.max(200, text.length * fontSize * 0.56),
    height: Math.max(fontSize * 1.4, 80),
    rotation: 0,
    flipX: false,
    flipY: false,
    text,
    fontFamily,
    fontSize,
    color,
    bold,
    italic,
    underline,
    align,
    letterSpacing,
    lineHeight,
    strokeColor,
    strokeWidth,
    shadowEnabled,
    shadowColor,
    shadowBlur,
    shadowOffsetY,
    adjustments: createDefaultAdjustments(),
    canvasVersion: 1,
  };
}

export function createShapeLayer({
  shapeKind = 'rounded',
  x = 200,
  y = 160,
  width = 240,
  height = 180,
  fill = '#0ea5e9',
  fillEnabled = true,
  stroke = '#ffffff',
  strokeWidth = 0,
  cornerRadius = 24,
  name = null,
}) {
  const label = SHAPE_KINDS.find((s) => s.id === shapeKind)?.label || 'Shape';
  return {
    id: nextLayerId('shape'),
    name: name || label,
    type: 'shape',
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    x,
    y,
    width,
    height,
    rotation: 0,
    flipX: false,
    flipY: false,
    shapeKind,
    fill,
    fillEnabled,
    stroke,
    strokeWidth,
    cornerRadius,
    adjustments: createDefaultAdjustments(),
    canvasVersion: 1,
  };
}

export function createStickerLayer({ stickerId, name, canvas, x, y, size = 180 }) {
  return {
    id: nextLayerId('sticker'),
    name: name || 'Sticker',
    type: 'sticker',
    stickerId,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    x,
    y,
    width: size,
    height: size,
    rotation: 0,
    flipX: false,
    flipY: false,
    canvas,
    originalCanvas: cloneCanvas(canvas),
    canvasVersion: 1,
    adjustments: createDefaultAdjustments(),
  };
}

export function createDefaultState() {
  return {
    doc: {
      name: 'Untitled',
      width: 1200,
      height: 900,
      hasContent: false,
      background: {
        mode: 'transparent',
        color: '#131722',
        gradientId: 'studio-dark',
        imageCanvas: null,
        imageName: '',
      },
      layers: [],
      activeLayerId: null,
    },
    ui: {
      tool: 'move',
      zoom: 1,
      panX: 0,
      panY: 0,
      rightTab: 'adjust',
      mobileDrawerOpen: false,
      mobileDrawerTab: 'layers',
      compareOriginal: false,
      showRulers: false,
      showSnapGuides: true,
      cropRect: null,
      cropAspect: 'free',
    },
    toolOptions: {
      fgColor: '#0ea5e9',
      bgColor: '#ffffff',
      brushSize: 18,
      brushOpacity: 1,
      brushHardness: 0.75,
      eraserSize: 28,
      eraserHardness: 0.7,
      wandTolerance: 22,
      wandFeather: 10,
      wandContiguous: true,
      wandDefringe: true,
      wandMode: 'erase', // 'erase' | 'sample-erase' | 'restore'
      shapeKind: 'rounded',
      shapeFill: '#0ea5e9',
      shapeStroke: '#ffffff',
      shapeStrokeWidth: 0,
      shapeRadius: 20,
      textFont: 'Inter, system-ui, sans-serif',
      textSize: 64,
      textColor: '#ffffff',
      textBold: true,
      textItalic: false,
      autoSelect: true,
    },
  };
}
