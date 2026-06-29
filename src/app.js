import { targetAt, cycleDuration } from './lib/patterns.js';
import { phaseAt, sessionDone, cyclesCompleted } from './lib/session.js';
import { createBreathSignal } from './lib/signal.js';
import { pearson, syncPercent, feedbackKey, createScorer } from './lib/sync.js';
import { drawGuide, drawWaves, drawLandmarks } from './render.js';
import { createPoseTracker } from './pose.js';

const WAVE_LEN = 240; // 波形に表示する点数

export async function createApp(opts) {
  const { video, guideCanvas, waveCanvas, overlayCanvas, pattern, totalCycles, onState, useCamera = true } = opts;

  const cycleSec = cycleDuration(pattern);
  // ベースラインは呼吸より十分遅く(姿勢ドリフトのみ吸収)、正規化窓は数サイクル分を確保。
  const signal = createBreathSignal({ baselineAlpha: 0.0008, windowSize: Math.round(cycleSec * 120) });
  const scorer = createScorer();
  // 相関は「直近1サイクル分(時間ベース)」で取る。止める局面でも窓内に吸う/吐くが含まれ、
  // 目標に分散が残るため同調率が算出できる。fpsに依存しないよう秒で管理する。
  const corrSec = cycleSec;
  const corrBuf = []; // { t, target, actual }
  const targetHist = [];
  const actualHist = [];

  let tracker = null;
  let stream = null;
  let running = false;
  let cancelled = false; // start()中にstop()されたか（カメラ起動レース対策）
  let startMs = null;
  let lastPose = null;

  // 内部解像度をCSS表示サイズに合わせる。レイアウト未確定(clientWidth=0)の間は
  // 触らず、確定後の最初の描画フレームで自己修復する。サイズ変更時のみ再設定。
  function ensureSize(canvas) {
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (cw > 0 && ch > 0 && (canvas.width !== cw || canvas.height !== ch)) {
      canvas.width = cw;
      canvas.height = ch;
    }
  }

  // 1サンプル分の処理（カメラ経路・ヘッドレス経路で共有）
  function processSample(rawY, tMs) {
    if (startMs == null) startMs = tMs;
    const elapsed = (tMs - startMs) / 1000;
    const target = targetAt(pattern, elapsed);
    const { position, valid } = signal.push(rawY);

    corrBuf.push({ t: elapsed, target, actual: position });
    while (corrBuf.length && corrBuf[0].t < elapsed - corrSec) corrBuf.shift();

    targetHist.push(target);
    actualHist.push(position);
    if (targetHist.length > WAVE_LEN) targetHist.shift();
    if (actualHist.length > WAVE_LEN) actualHist.shift();

    const corr = pearson(corrBuf.map((b) => b.target), corrBuf.map((b) => b.actual));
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
    // 完了フレームの通知は呼び出し側が finished 付きで一度だけ行う（二重発火を防ぐ）。
    if (onState && !state.done) onState(state);
    return state;
  }

  function render(state) {
    ensureSize(guideCanvas);
    ensureSize(overlayCanvas);
    ensureSize(waveCanvas);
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
      cancelled = false;
      [guideCanvas, waveCanvas, overlayCanvas].forEach(ensureSize);
      if (useCamera) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720, facingMode: 'user' },
          audio: false,
        });
        // 許可待ちの間に「やめる」等で停止された場合は、取得したストリームを解放して中断。
        if (cancelled) { stop(); return; }
        video.srcObject = stream;
        await video.play();
        tracker = await createPoseTracker();
        if (cancelled) { stop(); return; }
        running = true;
        requestAnimationFrame(loop);
      } else {
        running = true; // ヘッドレス: feedShoulderSample 駆動
      }
    },
    stop() {
      stop();
    },
    // カメラ無し検証用: 合成肩Yを直接流し込む。完了後は no-op（カメラループと挙動を揃える）。
    feedShoulderSample(rawY, tMs) {
      if (!running) return { done: true, score: scorer.score(), coverage: scorer.coverage() };
      const state = processSample(rawY, tMs);
      try { render(state); } catch { /* ヘッドレスでcanvas未接続でも続行 */ }
      if (state.done) {
        stop();
        if (onState) onState({ ...state, finished: true, score: scorer.score(), coverage: scorer.coverage() });
      }
      return { ...state, score: scorer.score(), coverage: scorer.coverage() };
    },
  };

  function stop() {
    running = false;
    cancelled = true; // start()のawait中なら、解決後にループを開始させない
    if (stream) {
      for (const t of stream.getTracks()) t.stop();
      stream = null;
    }
  }
}
