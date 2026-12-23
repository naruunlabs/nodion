
const BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/vision_bundle.mjs';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export const W = 1280, H = 720;
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];

export class KidsVision {
  constructor(video, canvas) {
    this.video = video;
    this.canvas = canvas;
    this.camOn = false;
    this.loading = false;
    this.err = '';
    this.lm = null;
    this.lastVT = -1;
    this.persons = [];
    this.prevCenter = null;
    this.motionEnergy = 0;
  }

  async startCamera() {
    if (this.camOn || this.loading) return this.camOn;
    this.loading = true;
    this.err = '';
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }, audio: false });
      this.video.srcObject = st;
      await this.video.play();
      if (!this.lm) {
        const { PoseLandmarker, FilesetResolver } = await import(BUNDLE);
        const vision = await FilesetResolver.forVisionTasks(WASM);
        try {
          this.lm = await PoseLandmarker.createFromOptions(vision, { baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' }, runningMode: 'VIDEO', numPoses: 2 });
        } catch (e) {
          this.lm = await PoseLandmarker.createFromOptions(vision, { baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: 2 });
        }
      }
      this.camOn = true;
      return true;
    } catch (e) {
      this.err = e && e.name === 'NotAllowedError' ? '카메라 권한을 [허용]해 주세요' : '카메라를 찾지 못했습니다';
      this.stopCamera();
      throw e;
    } finally {
      this.loading = false;
    }
  }

  async toggleCamera() {
    if (this.camOn) { this.stopCamera(); return false; }
    return this.startCamera();
  }

  stopCamera() {
    this.camOn = false;
    try { for (const t of this.video.srcObject?.getTracks() || []) t.stop(); } catch (e) {}
    this.video.srcObject = null;
  }

  update(nowMs, dt) {
    if (this.camOn && this.lm && this.video.readyState >= 2) {
      if (this.video.currentTime !== this.lastVT) {
        this.lastVT = this.video.currentTime;
        const r = this.lm.detectForVideo(this.video, nowMs);
        const vw = this.video.videoWidth, vh = this.video.videoHeight;
        const sc = H / vh, offX = (W - vw * sc) / 2;
        this.persons = (r.landmarks || []).map(L => L.map(p => ({ x: offX + (1 - p.x) * vw * sc, y: p.y * H, v: p.visibility ?? 1 })));
      }
    } else {
      this.persons = [];
    }
    let move = 0;
    if (this.camOn && this.persons.length) {
      const P = this.persons[0];
      const cx = (P[11].x + P[12].x + P[15].x + P[16].x) / 4;
      const cy = (P[11].y + P[12].y + P[15].y + P[16].y) / 4;
      if (this.prevCenter) move = Math.hypot(cx - this.prevCenter.x, cy - this.prevCenter.y) / Math.max(0.016, dt);
      this.prevCenter = { x: cx, y: cy };
    }
    this.motionEnergy += (move - this.motionEnergy) * Math.min(1, dt * 8);
  }

  hands() {
    const out = [];
    this.persons.forEach((P, pi) => {
      for (const wi of [15, 16]) {
        if ((P[wi].v ?? 1) > 0.35) out.push({ x: P[wi].x, y: P[wi].y, p: pi });
      }
    });
    return out;
  }

  bodyX() {
    if (this.persons.length) {
      const P = this.persons[0];
      return (P[11].x + P[12].x) / 2;
    }
    return W / 2;
  }

  checkAnimalPose(id) {
    if (!this.persons.length) return false;
    const P = this.persons[0];
    const shY = (P[11].y + P[12].y) / 2, hipY = (P[23].y + P[24].y) / 2;
    const torso = Math.max(40, hipY - shY);
    const lW = P[15], rW = P[16], head = P[0];
    const shW = Math.max(40, Math.abs(P[11].x - P[12].x));
    if (id === 'giraffe') return lW.y < head.y && rW.y < head.y;
    if (id === 'eagle') return Math.abs(lW.y - shY) < torso * 0.6 && Math.abs(rW.y - shY) < torso * 0.6 && Math.abs(lW.x - rW.x) > shW * 2.1;
    if (id === 'heart') return lW.y < head.y + torso * 0.25 && rW.y < head.y + torso * 0.25 && Math.hypot(lW.x - rW.x, lW.y - rW.y) < shW * 1.1;
    if (id === 'frog') return (P[23].y + P[24].y) / 2 > H * 0.56 || (lW.y > hipY - torso * 0.1 && rW.y > hipY - torso * 0.1);
    if (id === 'tree') return (lW.y < head.y) !== (rW.y < head.y);
    return false;
  }

  drawBackdrop(g) {
    if (this.camOn && this.video.readyState >= 2) {
      const vw = this.video.videoWidth, vh = this.video.videoHeight;
      const sc = H / vh, w = vw * sc, x = (W - w) / 2;
      g.save(); g.translate(x + w, 0); g.scale(-1, 1);
      g.filter = 'brightness(1.14) contrast(1.04)';
      g.drawImage(this.video, 0, 0, w, H);
      g.filter = 'none'; g.restore();
      g.fillStyle = 'rgba(20,35,60,.18)'; g.fillRect(0, 0, W, H);

      this.persons.forEach((P, pi) => {
        g.save();
        g.strokeStyle = pi === 0 ? 'rgba(56,189,248,.6)' : 'rgba(244,114,182,.6)';
        g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath();
        for (const [a, b] of BONES) {
          if ((P[a].v ?? 1) > 0.35 && (P[b].v ?? 1) > 0.35) { g.moveTo(P[a].x, P[a].y); g.lineTo(P[b].x, P[b].y); }
        }
        g.stroke(); g.restore();
      });
    } else {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#0F172A'); gr.addColorStop(1, '#1E293B');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.save(); g.fillStyle = '#FFFFFF'; g.font = '900 30px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(this.loading ? '📷 카메라와 AI 동작 인식을 켜는 중…' : (this.err || '카메라를 연결해 주세요'), W / 2, H / 2);
      g.restore();
    }
  }

  drawHands(g) {
    for (const h of this.hands()) {
      g.save();
      g.beginPath(); g.arc(h.x, h.y, 34, 0, Math.PI * 2);
      g.fillStyle = h.p === 0 ? 'rgba(255,122,47,.36)' : 'rgba(236,72,153,.36)'; g.fill();
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.stroke();
      g.font = '28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('✋', h.x, h.y + 1);
      g.restore();
    }
  }
}
