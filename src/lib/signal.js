export function ema(prev, value, alpha) {
  return prev == null ? value : prev + alpha * (value - prev);
}

export function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function createBreathSignal({
  smoothAlpha = 0.3,
  baselineAlpha = 0.02,
  windowSize = 120,
  minAmplitude = 0.01,
} = {}) {
  let smoothed = null;
  let baseline = null;
  const buf = [];
  return {
    push(rawY) {
      smoothed = ema(smoothed, rawY, smoothAlpha);
      baseline = ema(baseline, smoothed, baselineAlpha);
      // 吸う=肩上がる=Y減 → breathは正にしたいので符号反転
      const breath = -(smoothed - baseline);
      buf.push(breath);
      if (buf.length > windowSize) buf.shift();
      let mn = Infinity;
      let mx = -Infinity;
      for (const v of buf) {
        if (v < mn) mn = v;
        if (v > mx) mx = v;
      }
      const amplitude = mx - mn;
      const position = amplitude < 1e-6 ? 0.5 : clamp01((breath - mn) / amplitude);
      return { position, amplitude, valid: amplitude >= minAmplitude };
    },
    reset() {
      smoothed = null;
      baseline = null;
      buf.length = 0;
    },
  };
}
