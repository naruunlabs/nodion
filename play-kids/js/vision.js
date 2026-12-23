

const BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/vision_bundle.mjs';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export const W = 1280, H = 720;

export class KidsVision {
  constructor(video, canvas) {
    this.video = video;
    this.canvas = canvas;
    this.camOn = false;
    this.loading = false;
    this.lm = null;
    this.lastVT = -1;

    this.ptr = { x: 640, y: 360, down: false, speed: 0, lx: 640, ly: 360 };
    this.demoPose = 'idle';
    this.persons = [];
    this.prevCenter = null;
    this.motionEnergy = 0;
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
    this.canvas.addEventListener('pointermove', e => {
      const p = toPos(e);
      this.ptr.speed = Math.hypot(p.x - this.ptr.x, p.y - this.ptr.y);
      this.ptr.x = p.x; this.ptr.y = p.y;
    });
    this.canvas.addEventListener('pointerdown', e => {
      const p = toPos(e);
      this.ptr.x = p.x; this.ptr.y = p.y; this.ptr.down = true;
    });
    addEventListener('pointerup', () => { this.ptr.down = false; });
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
    } else {
      move = (this.ptr.speed / Math.max(0.016, dt)) * 0.7;
      this.ptr.speed *= 0.6;
    }
    this.motionEnergy += (move - this.motionEnergy) * Math.min(1, dt * 8);
  }

  hands() {
    if (this.camOn && this.persons.length) {
      const out = [];
      this.persons.forEach((P, pi) => {
        for (const wi of [15, 16]) {
          if ((P[wi].v ?? 1) > 0.35) out.push({ x: P[wi].x, y: P[wi].y, p: pi });
        }
      });
      return out;
    }
    return [{ x: this.ptr.x, y: this.ptr.y, p: 0, demo: true }];
  }

  bodyX() {
    if (this.camOn && this.persons.length) {
      const P = this.persons[0];
      return (P[11].x + P[12].x) / 2;
    }
    return this.ptr.x;
  }

  checkAnimalPose(id) {
    if (!this.camOn) return this.ptr.down || this.demoPose === id;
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
      g.filter = 'brightness(1.12) contrast(1.04)';
      g.drawImage(this.video, 0, 0, w, H);
      g.filter = 'none'; g.restore();

      g.fillStyle = 'rgba(20,35,60,.22)'; g.fillRect(0, 0, W, H);
    } else {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#E0F2FE'); gr.addColorStop(0.6, '#FEF9C3'); gr.addColorStop(1, '#DCFCE7');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);

      g.fillStyle = 'rgba(255,255,255,.65)';
      for (const [cx, cy, r] of [[180, 120, 42], [220, 110, 52], [265, 125, 38], [1020, 130, 46], [1070, 120, 56], [1120, 135, 36]]) {
        g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      }
    }
  }

  drawHands(g) {
    for (const h of this.hands()) {
      g.save();
      g.beginPath(); g.arc(h.x, h.y, 32, 0, Math.PI * 2);
      g.fillStyle = h.p === 0 ? 'rgba(255,122,47,.32)' : 'rgba(236,72,153,.32)'; g.fill();
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.stroke();
      g.font = '28px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('✋', h.x, h.y + 1);
      g.restore();
    }
  }
}
