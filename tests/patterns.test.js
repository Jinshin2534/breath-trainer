import { describe, it, expect } from 'vitest';
import { PATTERNS, PATTERN_LIST, cycleDuration, targetAt } from '../src/lib/patterns.js';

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

  it('追加呼吸法のサイクル長と吸いきり/吐ききり端点', () => {
    expect(cycleDuration(PATTERNS.coherent)).toBe(10); // 5-5
    expect(targetAt(PATTERNS.coherent, 5)).toBeCloseTo(1, 5);
    expect(targetAt(PATTERNS.coherent, 10)).toBeCloseTo(0, 5);

    expect(cycleDuration(PATTERNS.triangle)).toBe(12); // 4-4-4
    expect(targetAt(PATTERNS.triangle, 4)).toBeCloseTo(1, 5); // 吸いきり
    expect(targetAt(PATTERNS.triangle, 6)).toBeCloseTo(1, 5); // 止め中は保持
    expect(targetAt(PATTERNS.triangle, 12)).toBeCloseTo(0, 5);

    expect(cycleDuration(PATTERNS.relax)).toBe(12); // 4-8
    expect(targetAt(PATTERNS.relax, 4)).toBeCloseTo(1, 5);

    expect(cycleDuration(PATTERNS['711'])).toBe(18); // 7-11
    expect(targetAt(PATTERNS['711'], 7)).toBeCloseTo(1, 5);
    expect(targetAt(PATTERNS['711'], 18)).toBeCloseTo(0, 5);
  });

  it('PATTERN_LIST は全呼吸法を過不足なく含む', () => {
    const listIds = PATTERN_LIST.map((p) => p.id).sort();
    const allIds = Object.values(PATTERNS).map((p) => p.id).sort();
    expect(listIds).toEqual(allIds);
  });

  it('全呼吸法は inhale で始まり 0..1 に収まる', () => {
    for (const p of Object.values(PATTERNS)) {
      expect(p.phases[0].type).toBe('inhale');
      expect(typeof p.description).toBe('string');
      for (let t = 0; t < cycleDuration(p); t += 0.5) {
        const v = targetAt(p, t);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });
});
