import { describe, it, expect } from 'vitest';
import { pearson, syncPercent, feedbackKey, createScorer } from '../src/lib/sync.js';

const sine = (n, phase = 0) =>
  Array.from({ length: n }, (_, i) => Math.sin((i / n) * 4 * Math.PI + phase));

describe('pearson', () => {
  it('同位相は+1に近い', () => {
    const a = sine(40);
    expect(pearson(a, a)).toBeCloseTo(1, 5);
  });
  it('逆位相は-1に近い', () => {
    expect(pearson(sine(40), sine(40, Math.PI))).toBeLessThan(-0.9);
  });
  it('点数不足や定数列は0', () => {
    expect(pearson([1], [1])).toBe(0);
    expect(pearson([2, 2, 2], [1, 2, 3])).toBe(0);
  });
});

describe('syncPercent', () => {
  it('高相関は高%、負相関は0', () => {
    expect(syncPercent(1)).toBe(100);
    expect(syncPercent(0.5)).toBe(50);
    expect(syncPercent(-0.8)).toBe(0);
  });
});

describe('feedbackKey', () => {
  it('振幅不足はshallow', () => {
    expect(feedbackKey({ valid: false, correlation: 0.9 })).toBe('shallow');
  });
  it('高相関はgood', () => {
    expect(feedbackKey({ valid: true, correlation: 0.7 })).toBe('good');
  });
  it('低相関はadjust', () => {
    expect(feedbackKey({ valid: true, correlation: 0.2 })).toBe('adjust');
  });
});

describe('createScorer', () => {
  it('validな瞬間値のみ平均、coverageは有効割合', () => {
    const s = createScorer();
    s.add(80, true);
    s.add(0, false); // 無効は平均に含めない
    s.add(60, true);
    expect(s.score()).toBe(70);
    expect(s.coverage()).toBeCloseTo(2 / 3, 5);
  });
  it('有効データ無しはscore 0', () => {
    expect(createScorer().score()).toBe(0);
  });
  it('resetで累積がクリアされる', () => {
    const s = createScorer();
    s.add(90, true);
    s.add(50, true);
    expect(s.score()).toBe(70);
    s.reset();
    expect(s.score()).toBe(0);
    expect(s.coverage()).toBe(0);
    s.add(40, true);
    expect(s.score()).toBe(40);
  });
});
