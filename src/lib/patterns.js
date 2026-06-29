export const PATTERNS = {
  box: {
    id: 'box',
    label: 'ボックス呼吸 (4-4-4-4)',
    description: '集中とリセット。吸う・止める・吐く・止めるを均等に。',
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
    description: '入眠・深いリラックス。長く止めて、ゆっくり吐く。',
    phases: [
      { type: 'inhale', sec: 4 },
      { type: 'hold', sec: 7 },
      { type: 'exhale', sec: 8 },
    ],
  },
  belly: {
    id: 'belly',
    label: '腹式呼吸 (4-6)',
    description: 'やさしい基本の呼吸。お腹をふくらませて吐く。',
    phases: [
      { type: 'inhale', sec: 4 },
      { type: 'exhale', sec: 6 },
    ],
  },
  coherent: {
    id: 'coherent',
    label: 'コヒーレント呼吸 (5-5)',
    description: '自律神経を整える。1分6回の均等な呼吸。',
    phases: [
      { type: 'inhale', sec: 5 },
      { type: 'exhale', sec: 5 },
    ],
  },
  triangle: {
    id: 'triangle',
    label: '三角呼吸 (4-4-4)',
    description: '吸う・止める・吐くの3拍子。集中したいときに。',
    phases: [
      { type: 'inhale', sec: 4 },
      { type: 'hold', sec: 4 },
      { type: 'exhale', sec: 4 },
    ],
  },
  relax: {
    id: 'relax',
    label: 'リラックス呼吸 (4-8)',
    description: '吐く息を2倍に。緊張をゆるめ、気持ちを落ち着ける。',
    phases: [
      { type: 'inhale', sec: 4 },
      { type: 'exhale', sec: 8 },
    ],
  },
  '711': {
    id: '711',
    label: '7-11呼吸',
    description: '吐く息を最大限に長く。強い不安や緊張を鎮める。',
    phases: [
      { type: 'inhale', sec: 7 },
      { type: 'exhale', sec: 11 },
    ],
  },
};

// 画面に出す順序（やさしい→じっくり）。数値的キーの並び替えに依存しないよう明示する。
export const PATTERN_LIST = [
  PATTERNS.belly,
  PATTERNS.coherent,
  PATTERNS.box,
  PATTERNS.triangle,
  PATTERNS.relax,
  PATTERNS['478'],
  PATTERNS['711'],
];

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
