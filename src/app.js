import { targetAt } from './lib/patterns.js';
import { phaseAt, sessionDone, cyclesCompleted } from './lib/session.js';
import { createBreathSignal } from './lib/signal.js';
import { pearson, syncPercent, feedbackKey, createScorer } from './lib/sync.js';
import { drawGuide, drawWaves, drawLandmarks } from './render.js';
import { createPoseTracker } from './pose.js';

const FB_TEXT = {
  shallow: '動きが小さいです。肩を意識して深呼吸を',
  good: 'いい調子！その呼吸を続けて',
  adjust: 'ガイドの円に呼吸を合わせてみて',
};
const CORR_WINDOW = 90; // 相関を取る直近サンプル数
const WAVE_LEN = 240; // 波形に表示する点数

export async function createApp(opts) {
  const { video, guideCanvas, waveCanvas, overlayCanvas, pattern, totalCycles, onState, useCamera = true } = opts;

  const signal = createBreathSignal();
  const scorer = createScorer();
  const targetWin = [];
  const actualWin = [];
  const targetHist = [];
  const actualHist = [];

  let tracker = null;
  let stream = null;
  let running = false;
  let startMs = null;
  let lastPose = null;

  function fit(canvas) {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  }

  // 1サンプル分の処理（カメラ経路・ヘッドレス経路で共有）
  function processSample(rawY, tMs) {
    if (startMs == null) startMs = tMs;
    const elapsed = (tMs - startMs) / 1000;
    const target = targetAt(pattern, elapsed);
    const { position, valid } = signal.push(rawY);

    targetWin.push(target);
    actualWin.push(position);
    if (targetWin.length > CORR_WINDOW) targetWin.shift();
    if (actualWin.length > CORR_WINDOW) actualWin.shift();

    targetHist.push(target);
    actualHist.push(position);
    if (targetHist.length > WAVE_LEN) targetHist.shift();
    if (actualHist.length > WAVE_LEN) actualHist.shift();

    const corr = pearson(targetWin, actualWin);
    const pct = syncPercent(corr);
    scorer.add(pct, valid);
    const fbKey = feedbackKey({ valid, correlation: corr });

    const ph = phaseAt(pattern, elapsed);
    const state = {
      elapsed,
      target,
      position,
      valid,
      pct,
      fbKey,
      phase: ph,
      cycles: cyclesCompleted(pattern, elapsed),
      done: sessionDone(pattern, elapsed, totalCycles),
    };
    if (onState) onState(state);
    return state;
  }

  function render(state) {
    const gc = guideCanvas.getContext('2d');
    gc.clearRect(0, 0, guideCanvas.width, guideCanvas.height);
    drawGuide(gc, guideCanvas.width, guideCanvas.height, {
      type: state.phase.type,
      remaining: state.phase.phaseRemaining,
      target: state.target,
    });
    const oc = overlayCanvas.getContext('2d');
    oc.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    drawLandmarks(oc, overlayCanvas.width, overlayCanvas.height, lastPose);
    const wc = waveCanvas.getContext('2d');
    drawWaves(wc, waveCanvas.width, waveCanvas.height, targetHist, actualHist);
  }

  function loop() {
    if (!running) return;
    const tMs = performance.now();
    const mid = tracker.shoulderMidY(video, tMs);
    lastPose = mid;
    if (mid) {
      const state = processSample(mid.y, tMs);
      render(state);
      if (state.done) {
        stop();
        if (onState) onState({ ...state, finished: true, score: scorer.score(), coverage: scorer.coverage() });
        return;
      }
    }
    requestAnimationFrame(loop);
  }

  return {
    async start() {
      [guideCanvas, waveCanvas, overlayCanvas].forEach(fit);
      if (useCamera) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720, facingMode: 'user' },
          audio: false,
        });
        video.srcObject = stream;
        await video.play();
        tracker = await createPoseTracker();
        running = true;
        requestAnimationFrame(loop);
      } else {
        running = true; // ヘッドレス: feedShoulderSample 駆動
      }
    },
    stop() {
      stop();
    },
    // カメラ無し検証用: 合成肩Yを直接流し込む
    feedShoulderSample(rawY, tMs) {
      const state = processSample(rawY, tMs);
      try { render(state); } catch { /* ヘッドレスでcanvas未接続でも続行 */ }
      if (state.done && onState) {
        onState({ ...state, finished: true, score: scorer.score(), coverage: scorer.coverage() });
      }
      return { ...state, score: scorer.score(), coverage: scorer.coverage() };
    },
  };

  function stop() {
    running = false;
    if (stream) {
      for (const t of stream.getTracks()) t.stop();
      stream = null;
    }
  }
}
