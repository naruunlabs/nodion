

const BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/vision_bundle.mjs';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export const W = 1280, H = 720;

export class SilverVision {
  constructor(video, canvas) {
    this.video = video;
    this.canvas = canvas;
    this.camOn = false;
    this.loading = false;
    this.lm = null;
    this.lastVT = -1;
    this.persons = [];
    this.ptr = { x: 640, y: 360, down: false };

    this.armTopY = 140;
    this.armBotY = 580;
    this._bindMouse();
  }

  _bindMouse() {
    const toPos = e => {
      const r = this.canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(W, (e.clientX - r.left) * W / r.width)),
        y: Math.max(0, Math.min(H, (e.clientY - r.top) * H / r.height))
      };
    };
    this.canvas.addEventListener('pointermove', e => { const p = toPos(e); this.ptr.x = p.x; this.ptr.y = p.y; });
    this.canvas.addEventListener('pointerdown', e => { const p = toPos(e); this.ptr.x = p.x; this.ptr.y = p.y; this.ptr.down = true; });
    addEventListener('pointerup', () => { this.ptr.down = false; });
  }

  setCalibration(topY) {
    this.armTopY = Math.max(120, Math.min(440, topY || 140));
  }

  currentRawHandY() {
    if (this.camOn && this.persons.length) {
      const P = this.persons[0];
      return Math.min(P[15]?.y ?? 400, P[16]?.y ?? 400);
    }
    return this.ptr.y;
  }

  mapY(rawY) {
    if (this.armTopY <= 150) return rawY;
    const t = (rawY - this.armTopY) / Math.max(120, this.armBotY - this.armTopY);
    return Math.max(90, Math.min(H - 60, 130 + t * (this.armBotY - 130)));
  }

  async toggleCamera() {
    if (this.camOn) { this.stopCamera(); return false; }
    if (this.loading) return false;
    this.loading = true;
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
    } finally {
      this.loading = false;
    }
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
    if (this.camOn && this.persons.length) {
      const out = [];
      this.persons.forEach((P, pi) => {

        for (const [wi, side] of [[15, 'R'], [16, 'L']]) {
          if ((P[wi].v ?? 1) > 0.3) out.push({ x: P[wi].x, y: this.mapY(P[wi].y), side, p: pi });
        }
      });
      return out;
    }
    return [{ x: this.ptr.x, y: this.ptr.y, side: this.ptr.x < W / 2 ? 'L' : 'R', p: 0, demo: true }];
  }

  checkStretch(id) {
    if (!this.camOn) return this.ptr.down;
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
      g.filter = 'brightness(1.12)';
      g.drawImage(this.video, 0, 0, w, H);
      g.filter = 'none'; g.restore();
      g.fillStyle = 'rgba(10,25,30,.36)'; g.fillRect(0, 0, W, H);
    } else {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#13313B'); gr.addColorStop(1, '#1E3F38');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
  }

  drawHands(g) {
    for (const h of this.hands()) {
      g.save();
      g.beginPath(); g.arc(h.x, h.y, 38, 0, Math.PI * 2);
      g.fillStyle = 'rgba(253,224,71,.3)'; g.fill();
      g.strokeStyle = '#FDE047'; g.lineWidth = 6; g.stroke();
      g.font = '32px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('🤚', h.x, h.y + 2);
      g.restore();
    }
  }
}
