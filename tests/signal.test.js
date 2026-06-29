import { describe, it, expect } from 'vitest';
import { ema, clamp01, createBreathSignal } from '../src/lib/signal.js';

describe('signal helpers', () => {
  it('emaは初回に値そのものを返す', () => {
    expect(ema(null, 5, 0.3)).toBe(5);
  });
  it('emaは前値へ向かって移動平均する', () => {
    expect(ema(0, 10, 0.5)).toBe(5);
  });
  it('clamp01は0..1に丸める', () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(2)).toBe(1);
    expect(clamp01(0.4)).toBe(0.4);
  });
});

describe('createBreathSignal', () => {
  // 呼吸の合成: 肩Yは吸うと小さくなる(上がる)。0.5中心に±0.05で正弦波。
  function feedSine(sig, cycles, samplesPerCycle) {
    const out = [];
    const total = cycles * samplesPerCycle;
    for (let i = 0; i < total; i++) {
      const phase = (i / samplesPerCycle) * 2 * Math.PI;
      const rawY = 0.5 - 0.05 * Math.sin(phase); // 吸う(sin>0)でY減
      out.push(sig.push(rawY));
    }
    return out;
  }

  it('正弦呼吸でpositionが概ね0..1全域を使う', () => {
    const sig = createBreathSignal({ windowSize: 60 });
    const out = feedSine(sig, 5, 60);
    const tail = out.slice(-60).map((o) => o.position);
    expect(Math.min(...tail)).toBeLessThan(0.2);
    expect(Math.max(...tail)).toBeGreaterThan(0.8);
  });

  it('十分な振幅ならvalid=true', () => {
    const sig = createBreathSignal({ windowSize: 60, minAmplitude: 0.01 });
    const out = feedSine(sig, 5, 60);
    expect(out[out.length - 1].valid).toBe(true);
  });

  it('ほぼ静止(微小振幅)ならvalid=false', () => {
    const sig = createBreathSignal({ windowSize: 60, minAmplitude: 0.01 });
    let last;
    for (let i = 0; i < 300; i++) last = sig.push(0.5 + 0.0001 * Math.sin(i));
    expect(last.valid).toBe(false);
  });

  it('緩やかなドリフト(姿勢ずれ)を加えてもvalidな呼吸を検出', () => {
    const sig = createBreathSignal({ windowSize: 60 });
    let last;
    for (let i = 0; i < 300; i++) {
      const phase = (i / 60) * 2 * Math.PI;
      const drift = 0.0005 * i; // ゆっくり下がる
      last = sig.push(0.5 + drift - 0.05 * Math.sin(phase));
    }
    expect(last.valid).toBe(true);
    expect(last.position).toBeGreaterThanOrEqual(0);
    expect(last.position).toBeLessThanOrEqual(1);
  });
});
