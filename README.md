# LumaStudio — Pro Client-Side Photo Editor

LumaStudio is an original, fast, 100% client-side photo editor built with **Vite**, **Vanilla JavaScript (ES Modules)**, **Vanilla CSS**, and the **HTML5 Canvas 2D API**. Every edit happens privately in your browser — no backend or cloud uploads required.

## Features Download link click https://lumastudio-psi.vercel.app

1. **Upload & Edit Photos**
   - Open photos via file picker, drag-and-drop, clipboard paste (`Ctrl+V`), or multi-file layer import.
   - Includes a ready-to-edit studio sample photo and blank canvas presets (Instagram, YouTube Thumbnail, Full HD, Print Poster, etc.).
2. **Crop, Resize, Rotate & Flip**
   - Interactive rule-of-thirds crop tool with aspect-ratio presets (`Free`, `1:1`, `4:3`, `4:5`, `16:9`, `9:16`).
   - Resize Image / Canvas dialog with aspect-ratio lock and quick scale buttons (`0.5×`, `0.75×`, `1.5×`, `2×`).
   - Rotate (`±90°`, free rotation handle), flip horizontally/vertically (per layer or entire canvas), and smart center snapping.
3. **Text, Shapes & Stickers**
   - Editable text layers with inline canvas editing (double-click), 10 fonts, color, size, bold/italic/underline, alignment, outline stroke, and drop shadow.
   - Vector-backed shapes: Rectangle, Rounded Box, Circle/Oval, Triangle, Star, Pentagon, Hexagon, Arrow, Heart, Line.
   - 20 original inline SVG stickers organized into Badges, Accents, Icons, and Callouts.
4. **Filters & Adjustments**
   - Real-time non-destructive sliders: Brightness, Contrast, Saturation, Exposure, Warmth, Tint, Hue Shift, Sharpness, Blur, Vignette, Film Grain, Sepia, Grayscale, Invert.
   - 14 live-preview filter presets + creative pixel effects (Auto Enhance, Pixelate, Posterize, Threshold, Emboss, Solarize).
5. **Multiple Layers**
   - Image, raster, text, shape, and sticker layers with visibility toggle, lock toggle, opacity, 16 blend modes, drag-and-drop reorder, up/down reorder, rename (double-click), duplicate (`Ctrl+J`), merge down (`Ctrl+E`), flatten, and delete.
6. **Undo & Redo**
   - History manager supporting up to 40 named snapshots with `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y` and direct jump-to-state in the History list.
7. **Remove or Change Backgrounds**
   - One-click **Auto Remove BG** using edge-sampled perceptual color clustering, flood-fill/global removal, soft feathering, and rim defringing.
   - **Pick Color** click-to-erase wand, **Restore Brush**, **Restore Original Image**, plus manual Brush and Eraser tools.
   - Replace backgrounds with Transparency, Solid Color, Gradient Presets, or Custom Image.
8. **Export (PNG, JPG, WebP)**
   - Client-side `canvas.toBlob()` encoding with live preview, estimated file size, scale multiplier (`0.5×`, `1×`, `2×`), quality slider (JPG/WebP), and transparency matte color (JPG).
9. **Responsive Desktop & Mobile Design**
   - Modern Photoshop-style dark theme with left tool rail, center canvas viewport, and right inspector/layers sidebar.
   - Adapts cleanly on mobile with a compact horizontal tool rail, bottom navigation dock, collapsible panel drawer, and two-finger pinch-to-zoom.

## Project Structure

```text
lumastudio/
├── index.html                  # App shell and semantic workspace layout
├── package.json                # Vite build/dev scripts
├── README.md                   # Setup and usage documentation
├── public/
│   └── sample-camera.jpg       # Built-in studio demo photograph
└── src/
    ├── main.js                 # App bootstrap, event wiring, keyboard shortcuts
    ├── styles/
    │   └── main.css            # Design tokens, dark theme, desktop + mobile CSS
    ├── core/
    │   ├── state.js            # Document state, layer factories, presets
    │   ├── history.js          # Undo/Redo snapshot history manager
    │   ├── renderer.js         # Layer compositor, text/shape rendering, thumbnails
    │   ├── filters.js          # Adjustments, 14 presets, pixel effects
    │   ├── bgRemoval.js        # Perceptual color-distance BG removal & restore brush
    │   ├── stickers.js         # Original inline SVG sticker catalog
    │   └── exporter.js         # PNG / JPG / WebP encoding & download
    └── ui/
        ├── canvasController.js # Pan/zoom, transform handles, crop, brush, inline text
        ├── panels.js           # Adjust, Filters, BG, Stickers/History, and Layers panels
        ├── toolbar.js          # Topbar, tool rail, contextual options bar, status bar
        ├── modals.js           # New Canvas, Resize, Export, Shortcuts modals
        └── icons.js            # Crisp original SVG icons
```

## Setup & Development

### Prerequisites
- Node.js `>= 20` (tested with `v22.23.5`)
- npm

### Commands

```bash
cd lumastudio
npm install
npm run dev       # Start local development server
npm run build     # Build production bundle into dist/
npm run preview   # Preview the production build locally
```

## Keyboard Shortcuts

| Action | Shortcut |
| --- | --- |
| Move / Transform | `V` |
| Crop | `C` |
| Background Wand | `W` |
| Brush / Eraser | `B` / `E` |
| Fill / Eyedropper | `G` / `I` |
| Text / Shape / Sticker | `T` / `U` / `S` |
| Hand Pan / Zoom | `H` (or hold `Space`) / `Z` |
| Undo / Redo | `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z` |
| Duplicate / Merge Down | `Ctrl/Cmd + J` / `Ctrl/Cmd + E` |
| Fit Canvas / Zoom | `Ctrl/Cmd + 0` / `Ctrl/Cmd + +/-` |
| Open / Export | `Ctrl/Cmd + O` / `Ctrl/Cmd + S` |
| Delete Layer / Swap Colors | `Delete` / `X` |
