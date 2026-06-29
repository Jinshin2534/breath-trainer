import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';

const WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

const LEFT_SHOULDER = 11;
const RIGHT_SHOULDER = 12;

export async function createPoseTracker() {
  const vision = await FilesetResolver.forVisionTasks(WASM_BASE);
  const build = (delegate) =>
    PoseLandmarker.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
    });
  // GPUデリゲート未対応の端末ではCPUにフォールバック。
  let landmarker;
  try {
    landmarker = await build('GPU');
  } catch {
    landmarker = await build('CPU');
  }

  return {
    shoulderMidY(video, timestampMs) {
      const res = landmarker.detectForVideo(video, timestampMs);
      const lm = res.landmarks?.[0];
      if (!lm) return null;
      const left = lm[LEFT_SHOULDER];
      const right = lm[RIGHT_SHOULDER];
      if (!left || !right) return null;
      return { y: (left.y + right.y) / 2, left, right };
    },
  };
}
