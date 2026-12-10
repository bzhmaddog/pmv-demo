import { CanvasLayer, Dmd, DotShape, TextLayer } from 'h5dmd';
import { renderPictogram } from './pictograms.js';

// --- Messages (override with ?l1=...&l2=...&l3=...&l4=...) ------------------------
const params = new URLSearchParams(location.search);
const KEYS = ['l1', 'l2', 'l3', 'l4'];
const MESSAGES = KEYS.some(k => params.has(k))
  ? [KEYS.map(k => params.get(k) ?? '')]
  : [
      ['JOYEUX', 'NOËL', 'À TOUS', 'LES PASSAGERS'],
      ['LE PÈRE NOËL', 'EMBARQUE', 'AU PROCHAIN', 'DÉPART'],
      ['TRAVERSÉE', 'DU 24 DÉC.', 'LANNION', 'PRIORITAIRES'],
      ['BONNES', 'FÊTES', 'DE FIN', "D'ANNÉE"],
      ['MEILLEURS', 'VOEUX', 'POUR', '2027'],
    ];
const MESSAGE_DURATION = Number(params.get('duration') ?? 5000);

// --- DMD sizing: fill the viewport --------------------------------------------------
const DOT_SPACE = 4; // gap between dots, in screen pixels
const TARGET_DOTS_X = Number(params.get('dots') ?? 192); // horizontal resolution
// The resolution stays at TARGET_DOTS_X whatever the gap: a wider DOT_SPACE makes the dots
// smaller, not fewer (fewer dots = smaller, less legible text).
const dotSize = Math.max(1, Math.floor(window.innerWidth / TARGET_DOTS_X) - DOT_SPACE);
const pitch = dotSize + DOT_SPACE;

const canvas = document.getElementById('dmd');
canvas.width = Math.floor(window.innerWidth / pitch) * pitch;
canvas.height = Math.floor(window.innerHeight / pitch) * pitch;

const dmd = new Dmd(canvas, {
  dotSize,
  dotSpace: DOT_SPACE,
  dotShape: DotShape.Circle,
  backgroundBrightness: 1,
  brightness: 1,
  showFPS: params.has('fps'),
});
await dmd.init();
dmd.run();
if (params.has('debug')) window.dmd = dmd;

// --- Layout: pictogram square on the left, 4 text lines on the right ---------------
const W = dmd.width;
const H = dmd.height;
const margin = Math.max(1, Math.round(H * 0.04));
const PICTO_SCALE = 0.8; // pictogram size relative to the full height / 30% of the width
const pictoSize = Math.round(Math.min(H - 2 * margin, W * 0.3) * PICTO_SCALE);
const separatorX = margin * 3 + pictoSize - 1; // amber line between pictogram and text
// Text area: same gap after the separator as before the right edge, so the longest line is centred.
const textLeft = separatorX + 1 + margin;
const textWidth = W - textLeft - margin;
const lineHeight = Math.floor((H - 2 * margin) / 4);

const pictoBitmap = renderPictogram(pictoSize);
dmd.addLayer(CanvasLayer, 'picto', {
  width: pictoSize,
  height: pictoSize,
  position: { left: margin * 2, top: Math.round((H - pictoSize) / 2) },
}, layer => {
  layer.setDrawFunction(({ drawBitmap }) => drawBitmap(pictoBitmap));
  layer.draw();
});

// thin amber separator between pictogram and text
dmd.addLayer(CanvasLayer, 'separator', {
  width: 1,
  height: H - 2 * margin,
  position: { left: separatorX, top: margin },
}, layer => {
  layer.setDrawFunction(({ fillColor }) => fillColor('#5A3C00'));
  layer.draw();
});

// One font size for every line of every message (real panels never mix sizes):
// the largest size at which the longest line still fits the text area.
const TEXT_COLOR = '#FFB000';
// Panel fonts (files in public/fonts/, declared in index.html). Pick one with ?font=overpass
const FONTS = {
  roadrage: { family: '"Road Rage"', weight: 400 },
  overpass: { family: 'Overpass', weight: 600 },
};
const FONT = FONTS[params.get('font')] ?? FONTS.overpass;
const FALLBACK = '"Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif';
const FONT_FAMILY = `${FONT.family}, ${FALLBACK}`;
const FONT_WEIGHT = String(FONT.weight); // passed as TextLayer's fontStyle (prefix of the CSS font)
// Web fonts load lazily: make sure the panel font is ready before measuring/rendering.
await document.fonts.load(`${FONT_WEIGHT} 20px ${FONT.family}`).catch(() => {});
const measure = document.createElement('canvas').getContext('2d');
let fontSize = Math.floor(lineHeight * 0.85);
const fits = size => {
  measure.font = `${FONT_WEIGHT} ${size}px ${FONT_FAMILY}`;
  return MESSAGES.flat().every(t => measure.measureText(t).width <= textWidth);
};
while (fontSize > 4 && !fits(fontSize)) fontSize--;

// Note: with antialiasing off, h5dmd keeps only fully covered dots (threshold 255 in
// text-layer.js), so thin strokes can break apart at small sizes.
const lines = [0, 1, 2, 3].map(i =>
  dmd.addLayer(TextLayer, `line${i + 1}`, {
    width: textWidth,
    height: lineHeight,
    position: { left: textLeft, top: margin + i * lineHeight },
    text: MESSAGES[0][i] ?? '',
    color: TEXT_COLOR,
    fontFamily: FONT_FAMILY,
    fontStyle: FONT_WEIGHT,
    fontSize,
    fontUnit: 'px',
    hAlign: 'center',
    vAlign: 'middle'
  }),
);
const showMessage = msg => lines.forEach((layer, i) => layer.setText(msg[i] ?? ''));

// --- Message rotation (text only; the pictogram stays) ------------------------------
let index = 0;
if (MESSAGES.length > 1) {
  setInterval(() => {
    index = (index + 1) % MESSAGES.length;
    showMessage(MESSAGES[index]);
  }, MESSAGE_DURATION);
}

// --- Fullscreen & resize -----------------------------------------------------------
document.addEventListener('dblclick', () => {
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen();
});
document.addEventListener('keydown', e => {
  if (e.key === 'f') void document.documentElement.requestFullscreen();
});
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => location.reload(), 300); // DMD resolution is fixed at init
});
