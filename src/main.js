import { createApp } from './app.js';
import { PATTERNS } from './lib/patterns.js';

const $ = (id) => document.getElementById(id);
const screens = { start: $('start'), practice: $('practice'), result: $('result') };
function show(name) {
  for (const [k, el] of Object.entries(screens)) el.classList.toggle('hidden', k !== name);
}

let app = null;

function setFeedback(state) {
  const FB = {
    shallow: '動きが小さいです。肩を意識して深呼吸を',
    good: 'いい調子！その呼吸を続けて',
    adjust: 'ガイドの円に呼吸を合わせてみて',
  };
  $('feedback').textContent = FB[state.fbKey] ?? '';
}

async function begin() {
  $('start-error').textContent = '';
  const pattern = PATTERNS[$('pattern-select').value];
  const totalCycles = Number($('cycle-select').value);
  const btn = $('start-btn');
  btn.disabled = true;
  btn.textContent = '起動中…';
  try {
    app = await createApp({
      video: $('video'),
      guideCanvas: $('guide'),
      waveCanvas: $('wave'),
      overlayCanvas: $('overlay'),
      pattern,
      totalCycles,
      useCamera: true,
      onState: (state) => {
        if (state.finished) {
          $('score-num').textContent = String(state.score);
          $('result-detail').textContent = `${state.cycles}サイクル / 計測できた割合 ${Math.round(state.coverage * 100)}%`;
          show('result');
        } else {
          setFeedback(state);
        }
      },
    });
    window.__app = app;
    show('practice');
    await app.start();
  } catch (err) {
    console.error(err);
    show('start');
    $('start-error').textContent =
      err && (err.name === 'NotAllowedError' || err.name === 'NotFoundError')
        ? 'カメラを使用できませんでした。許可を確認してもう一度お試しください。'
        : '起動に失敗しました。コンソールを確認してください。';
  } finally {
    btn.disabled = false;
    btn.textContent = 'カメラを許可して始める';
  }
}

$('start-btn').addEventListener('click', begin);
$('stop-btn').addEventListener('click', () => { app?.stop(); show('start'); });
$('again-btn').addEventListener('click', begin);
$('menu-btn').addEventListener('click', () => show('start'));
