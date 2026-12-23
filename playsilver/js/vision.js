
const BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/vision_bundle.mjs';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export const W = 1280, H = 720;
const UPPER_BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24]];

export class SilverVision {
  constructor(video, canvas) {
    this.video = video;
    this.canvas = canvas;
    this.camOn = false;
    this.loading = false;
    this.err = '';
    this.lm = null;
    this.lastVT = -1;
    this.persons = [];
    this.armTopY = 140;
    this.armBotY = 580;
  }

  setCalibration(topY) {
    this.armTopY = Math.max(120, Math.min(440, topY || 140));
  }

  currentRawHandY() {
    if (this.persons.length) {
      const P = this.persons[0];
      return Math.min(P[15]?.y ?? 400, P[16]?.y ?? 400);
    }
    return 360;
  }

  mapY(rawY) {
    if (this.armTopY <= 150) return rawY;
    const t = (rawY - this.armTopY) / Math.max(120, this.armBotY - this.armTopY);
    return Math.max(90, Math.min(H - 60, 130 + t * (this.armBotY - 130)));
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

  update(nowMs) {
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
  }

  hands() {
    const out = [];
    this.persons.forEach((P, pi) => {
      for (const [wi, side] of [[15, 'R'], [16, 'L']]) {
        if ((P[wi].v ?? 1) > 0.3) out.push({ x: P[wi].x, y: this.mapY(P[wi].y), side, p: pi });
      }
    });
    return out;
  }

  checkStretch(id) {
    if (!this.persons.length) return false;
    const P = this.persons[0];
    const shY = (P[11].y + P[12].y) / 2;
    const shW = Math.max(40, Math.abs(P[11].x - P[12].x));
    const lY = this.mapY(P[15].y), rY = this.mapY(P[16].y);
    const upLine = Math.min(shY - shW * 0.2, 300);
    if (id === 'both_up') return lY < upLine && rY < upLine;
    if (id === 'open') return Math.abs(P[15].x - P[16].x) > shW * 1.85;
    if (id === 'right_up') return lY < upLine || rY < upLine;
    if (id === 'left_up') return lY < upLine || rY < upLine;
    if (id === 'clap') return Math.hypot(P[15].x - P[16].x, P[15].y - P[16].y) < shW * 0.7;
    if (id === 'tilt') return Math.abs(P[11].y - P[12].y) > shW * 0.16;
    return false;
  }

  drawBackdrop(g) {
    if (this.camOn && this.video.readyState >= 2) {
      const vw = this.video.videoWidth, vh = this.video.videoHeight;
      const sc = H / vh, w = vw * sc, x = (W - w) / 2;
      g.save(); g.translate(x + w, 0); g.scale(-1, 1);
      g.filter = 'brightness(1.14)';
      g.drawImage(this.video, 0, 0, w, H);
      g.filter = 'none'; g.restore();
      g.fillStyle = 'rgba(10,25,30,.28)'; g.fillRect(0, 0, W, H);

      this.persons.forEach((P, pi) => {
        g.save();
        g.strokeStyle = pi === 0 ? 'rgba(94,234,212,.62)' : 'rgba(253,224,71,.62)';
        g.lineWidth = 5; g.lineCap = 'round';
        g.beginPath();
        for (const [a, b] of UPPER_BONES) {
          if ((P[a].v ?? 1) > 0.3 && (P[b].v ?? 1) > 0.3) { g.moveTo(P[a].x, P[a].y); g.lineTo(P[b].x, P[b].y); }
        }
        g.stroke(); g.restore();
      });
    } else {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#13313B'); gr.addColorStop(1, '#1E3F38');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.save(); g.fillStyle = '#FFFDF7'; g.font = '900 32px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(this.loading ? '카메라와 상체 인식을 켜는 중입니다…' : (this.err || '카메라를 연결해 주세요'), W / 2, H / 2);
      g.restore();
    }
  }

  drawHands(g) {
    for (const h of this.hands()) {
      g.save();
      g.beginPath(); g.arc(h.x, h.y, 38, 0, Math.PI * 2);
      g.fillStyle = 'rgba(246,211,101,.28)'; g.fill();
      g.strokeStyle = '#F6D365'; g.lineWidth = 5; g.stroke();
      g.beginPath(); g.arc(h.x, h.y, 12, 0, Math.PI * 2);
      g.fillStyle = '#FCF9F2'; g.fill();
      g.strokeStyle = '#14453D'; g.lineWidth = 3; g.stroke();
      g.restore();
    }
  }
}
