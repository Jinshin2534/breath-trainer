export const PATTERNS = {
  box: {
    id: 'box',
    label: 'ボックス呼吸 (4-4-4-4)',
    phases: [
      { type: 'inhale', sec: 4 },
      { type: 'hold', sec: 4 },
      { type: 'exhale', sec: 4 },
      { type: 'hold', sec: 4 },
    ],
  },
  '478': {
    id: '478',
    label: '4-7-8呼吸',
    phases: [
      { type: 'inhale', sec: 4 },
      { type: 'hold', sec: 7 },
      { type: 'exhale', sec: 8 },
    ],
  },
  belly: {
    id: 'belly',
    label: '腹式呼吸 (4-6)',
    phases: [
      { type: 'inhale', sec: 4 },
      { type: 'exhale', sec: 6 },
    ],
  },
};

export function cycleDuration(pattern) {
  return pattern.phases.reduce((s, p) => s + p.sec, 0);
}

// smoothstep: 端点を厳密に保ちつつ滑らかに補間
const smooth = (x) => x * x * (3 - 2 * x);

// 呼吸位置 0(吐ききり)..1(吸いきり) を時刻t(秒)で返す。1サイクルでmod。
export function targetAt(pattern, t) {
  const dur = cycleDuration(pattern);
  let tt = ((t % dur) + dur) % dur;
  let level = 0; // サイクル開始時は吐ききり
  for (const p of pattern.phases) {
    if (tt < p.sec) {
      const frac = p.sec === 0 ? 1 : tt / p.sec;
      const e = smooth(frac);
      if (p.type === 'inhale') return level + (1 - level) * e;
      if (p.type === 'exhale') return level + (0 - level) * e;
      return level; // hold
    }
    tt -= p.sec;
    if (p.type === 'inhale') level = 1;
    else if (p.type === 'exhale') level = 0;
  }
  return level;
}
