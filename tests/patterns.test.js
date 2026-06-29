import { describe, it, expect } from 'vitest';
import { PATTERNS, cycleDuration, targetAt } from '../src/lib/patterns.js';

describe('patterns', () => {
  it('boxの1サイクルは16秒', () => {
    expect(cycleDuration(PATTERNS.box)).toBe(16);
  });

  it('inhale開始(t=0)は吐ききり0', () => {
    expect(targetAt(PATTERNS.box, 0)).toBeCloseTo(0, 5);
  });

  it('inhale終端(t=4)は吸いきり1', () => {
    expect(targetAt(PATTERNS.box, 4)).toBeCloseTo(1, 5);
  });

  it('hold中(t=6)は1を保持', () => {
    expect(targetAt(PATTERNS.box, 6)).toBeCloseTo(1, 5);
  });

  it('exhale終端(t=12)は0', () => {
    expect(targetAt(PATTERNS.box, 12)).toBeCloseTo(0, 5);
  });

  it('inhale中点(t=2)は単調増加で0と1の間', () => {
    const v = targetAt(PATTERNS.box, 2);
    expect(v).toBeGreaterThan(0);
    expect(v).toBeLessThan(1);
  });

  it('1サイクルでループする(t=16はt=0と同じ)', () => {
    expect(targetAt(PATTERNS.box, 16)).toBeCloseTo(targetAt(PATTERNS.box, 0), 5);
  });

  it('478は吸4止7吐8', () => {
    expect(cycleDuration(PATTERNS['478'])).toBe(19);
    expect(targetAt(PATTERNS['478'], 4)).toBeCloseTo(1, 5);
    expect(targetAt(PATTERNS['478'], 11)).toBeCloseTo(1, 5); // 止め終端
    expect(targetAt(PATTERNS['478'], 19)).toBeCloseTo(0, 5);
  });

  it('腹式は吸4吐6(止めなし)で吸いきり1・吐ききり0', () => {
    expect(cycleDuration(PATTERNS.belly)).toBe(10);
    expect(targetAt(PATTERNS.belly, 0)).toBeCloseTo(0, 5);
    expect(targetAt(PATTERNS.belly, 4)).toBeCloseTo(1, 5); // 吸いきり
    expect(targetAt(PATTERNS.belly, 10)).toBeCloseTo(0, 5); // 吐ききり=サイクル末
    const mid = targetAt(PATTERNS.belly, 7); // 吐く途中
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
  });
});
