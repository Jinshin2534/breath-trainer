export function pearson(a, b) {
  const n = Math.min(a.length, b.length);
  if (n < 2) return 0;
  let sa = 0;
  let sb = 0;
  for (let i = 0; i < n; i++) {
    sa += a[i];
    sb += b[i];
  }
  const ma = sa / n;
  const mb = sb / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    const xa = a[i] - ma;
    const xb = b[i] - mb;
    num += xa * xb;
    da += xa * xa;
    db += xb * xb;
  }
  if (da === 0 || db === 0) return 0;
  return num / Math.sqrt(da * db);
}

export function syncPercent(correlation) {
  return Math.round(Math.max(0, correlation) * 100);
}

export function feedbackKey({ valid, correlation }) {
  if (!valid) return 'shallow';
  if (correlation >= 0.6) return 'good';
  return 'adjust';
}

export function createScorer() {
  let sum = 0;
  let count = 0;
  let total = 0;
  return {
    add(pct, valid) {
      total++;
      if (valid) {
        sum += pct;
        count++;
      }
    },
    score() {
      return count ? Math.round(sum / count) : 0;
    },
    coverage() {
      return total ? count / total : 0;
    },
    reset() {
      sum = 0;
      count = 0;
      total = 0;
    },
  };
}
