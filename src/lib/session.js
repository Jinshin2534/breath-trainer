import { cycleDuration } from './patterns.js';

export function phaseAt(pattern, elapsed) {
  const dur = cycleDuration(pattern);
  const cycleIndex = Math.floor(elapsed / dur);
  let tt = elapsed - cycleIndex * dur;
  for (let i = 0; i < pattern.phases.length; i++) {
    const p = pattern.phases[i];
    if (tt < p.sec) {
      return {
        cycleIndex,
        phaseIndex: i,
        type: p.type,
        phaseElapsed: tt,
        phaseRemaining: p.sec - tt,
      };
    }
    tt -= p.sec;
  }
  const lastIdx = pattern.phases.length - 1;
  const last = pattern.phases[lastIdx];
  return { cycleIndex, phaseIndex: lastIdx, type: last.type, phaseElapsed: last.sec, phaseRemaining: 0 };
}

export function cyclesCompleted(pattern, elapsed) {
  return Math.floor(elapsed / cycleDuration(pattern));
}

export function sessionDone(pattern, elapsed, totalCycles) {
  return elapsed >= cycleDuration(pattern) * totalCycles;
}
