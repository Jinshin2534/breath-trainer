import { describe, it, expect } from 'vitest';
import { PATTERNS } from '../src/lib/patterns.js';
import { phaseAt, cyclesCompleted, sessionDone } from '../src/lib/session.js';

describe('session', () => {
  it('t=0はcycle0のinhale開始', () => {
    const p = phaseAt(PATTERNS.box, 0);
    expect(p.cycleIndex).toBe(0);
    expect(p.type).toBe('inhale');
    expect(p.phaseRemaining).toBe(4);
  });

  it('t=5はhold(1秒経過,残り3)', () => {
    const p = phaseAt(PATTERNS.box, 5);
    expect(p.type).toBe('hold');
    expect(p.phaseIndex).toBe(1);
    expect(p.phaseElapsed).toBeCloseTo(1, 5);
    expect(p.phaseRemaining).toBeCloseTo(3, 5);
  });

  it('t=9はexhale', () => {
    expect(phaseAt(PATTERNS.box, 9).type).toBe('exhale');
  });

  it('t=17は2サイクル目のinhale', () => {
    const p = phaseAt(PATTERNS.box, 17);
    expect(p.cycleIndex).toBe(1);
    expect(p.type).toBe('inhale');
  });

  it('cyclesCompletedは経過/サイクル長の整数部', () => {
    expect(cyclesCompleted(PATTERNS.box, 0)).toBe(0);
    expect(cyclesCompleted(PATTERNS.box, 16)).toBe(1);
    expect(cyclesCompleted(PATTERNS.box, 33)).toBe(2);
  });

  it('sessionDoneは目標サイクル到達で真', () => {
    expect(sessionDone(PATTERNS.box, 31, 2)).toBe(false);
    expect(sessionDone(PATTERNS.box, 32, 2)).toBe(true);
  });
});
