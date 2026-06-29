const PHASE_LABEL = { inhale: '吸う', hold: '止める', exhale: '吐く' };

export function drawGuide(ctx, w, h, { type, remaining, target }) {
  const cx = w / 2;
  const cy = h / 2;
  const minR = Math.min(w, h) * 0.12;
  const maxR = Math.min(w, h) * 0.38;
  const r = minR + (maxR - minR) * target;

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(88,166,255,0.18)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(88,166,255,0.9)';
  ctx.stroke();

  ctx.fillStyle = '#e6edf3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${Math.round(minR * 0.5)}px system-ui, sans-serif`;
  ctx.fillText(PHASE_LABEL[type] ?? '', cx, cy - 10);
  ctx.font = `${Math.round(minR * 0.7)}px system-ui, sans-serif`;
  ctx.fillText(String(Math.ceil(remaining)), cx, cy + minR * 0.55);
}

function drawSeries(ctx, w, h, hist, color, width) {
  if (hist.length < 2) return;
  const n = hist.length;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * w;
    const y = h - hist[i] * h; // position 0..1 → 下から上
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

export function drawWaves(ctx, w, h, targetHist, actualHist) {
  ctx.clearRect(0, 0, w, h);
  drawSeries(ctx, w, h, targetHist, 'rgba(88,166,255,0.55)', 3); // お手本=淡
  drawSeries(ctx, w, h, actualHist, 'rgba(63,185,80,0.95)', 2.5); // 実測=濃
}

export function drawLandmarks(ctx, w, h, pose) {
  if (!pose) return;
  const mx = (x) => (1 - x) * w; // 鏡像
  const my = (y) => y * h;
  ctx.beginPath();
  ctx.moveTo(mx(pose.left.x), my(pose.left.y));
  ctx.lineTo(mx(pose.right.x), my(pose.right.y));
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const p of [pose.left, pose.right]) {
    ctx.beginPath();
    ctx.arc(mx(p.x), my(p.y), 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(63,185,80,0.9)';
    ctx.fill();
  }
}
