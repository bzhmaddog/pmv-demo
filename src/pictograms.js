// Pictogram drawn at 1 canvas pixel = 1 DMD dot: a symbolised boat on waves.
const BLUE = '#1E5BD8';
const WHITE = '#FFFFFF';

function wave(ctx, s, y, amp, thickness) {
  const periods = 3;
  const x0 = s * 0.12, x1 = s * 0.88;
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 0.5) {
    const t = ((x - x0) / (x1 - x0)) * periods * Math.PI * 2;
    const yy = y + Math.sin(t) * amp;
    x === x0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
  }
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.strokeStyle = WHITE;
  ctx.stroke();
}

export function drawBoat(ctx, s) {
  // blue square panel with a white rim (information-sign style)
  const r = s * 0.1;
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.roundRect(0, 0, s, s, r); ctx.fill();
  const b = Math.max(1, Math.round(s * 0.04));
  ctx.fillStyle = BLUE;
  ctx.beginPath(); ctx.roundRect(b, b, s - 2 * b, s - 2 * b, r * 0.8); ctx.fill();

  ctx.fillStyle = WHITE;
  // hull
  ctx.beginPath();
  ctx.moveTo(s * 0.18, s * 0.6);
  ctx.lineTo(s * 0.82, s * 0.6);
  ctx.lineTo(s * 0.7, s * 0.71);
  ctx.lineTo(s * 0.3, s * 0.71);
  ctx.closePath();
  ctx.fill();
  // mast
  ctx.fillRect(s * 0.485, s * 0.16, Math.max(1, s * 0.03), s * 0.42);
  // mainsail (right of mast)
  ctx.beginPath();
  ctx.moveTo(s * 0.53, s * 0.18);
  ctx.lineTo(s * 0.76, s * 0.55);
  ctx.lineTo(s * 0.53, s * 0.55);
  ctx.closePath();
  ctx.fill();
  // jib (left of mast)
  ctx.beginPath();
  ctx.moveTo(s * 0.47, s * 0.25);
  ctx.lineTo(s * 0.47, s * 0.55);
  ctx.lineTo(s * 0.28, s * 0.55);
  ctx.closePath();
  ctx.fill();

  // waves
  const th = Math.max(1, s * 0.045);
  wave(ctx, s, s * 0.78, s * 0.025, th);
  wave(ctx, s, s * 0.87, s * 0.025, th);
}

// Returns a CPU-backed canvas (drawImage-compatible, accepted by drawBitmap).
export function renderPictogram(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  drawBoat(c.getContext('2d', { willReadFrequently: true }), size);
  return c;
}
