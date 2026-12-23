
const BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/vision_bundle.mjs';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export const W = 1280, H = 720;
const UPPER_BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24]];
export const PCOL = ['#2DD4BF', '#38BDF8'];

export class SilverVision {
  constructor(video) {
    this.video = video;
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
      return Math.min(P[15]?.y ?? 380, P[16]?.y ?? 380);
    }
    return 360;
  }

  mapY(rawY) {
    if (this.armTopY <= 150) return rawY;
    const t = (rawY - this.armTopY) / Math.max(120, this.armBotY - this.armTopY);
    return Math.max(95, Math.min(H - 60, 130 + t * (this.armBotY - 130)));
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
        const raw = (r.landmarks || []).map(L => L.map(p => ({ x: offX + (1 - p.x) * vw * sc, y: p.y * H, v: p.visibility ?? 1 })));
        this.persons = raw.sort((a, b) => ((a[11].x + a[12].x) / 2) - ((b[11].x + b[12].x) / 2));
      }
    } else {
      this.persons = [];
    }
  }

  get playerCount() { return this.persons.length; }

  hands() {
    const out = [];
    this.persons.forEach((P, pi) => {
      for (const [wi, ii, side] of [[15, 19, 'R'], [16, 20, 'L']]) {
        const w = P[wi]; if (!w || (w.v ?? 1) < 0.3) continue;
        const idx = P[ii];
        let x = w.x, y = w.y;
        if (idx && (idx.v ?? 1) > 0.35 && Math.hypot(idx.x - w.x, idx.y - w.y) < 120) {
          x = w.x + (idx.x - w.x) * 0.45; y = w.y + (idx.y - w.y) * 0.45;
        }
        out.push({ x, y: this.mapY(y), side, p: pi });
      }
    });
    return out;
  }

  checkStretch(id) {
    if (!this.persons.length) return false;
    return this.persons.some(P => {
      const shY = (P[11].y + P[12].y) / 2;
      const shW = Math.max(40, Math.abs(P[11].x - P[12].x));
      const lY = this.mapY(P[15].y), rY = this.mapY(P[16].y);
      const upLine = Math.min(shY - shW * 0.15, 310);
      if (id === 'both_up') return lY < upLine && rY < upLine;
      if (id === 'open') return Math.abs(P[15].x - P[16].x) > shW * 1.8;
      if (id === 'right_up') return lY < upLine || rY < upLine;
      if (id === 'left_up') return lY < upLine || rY < upLine;
      if (id === 'clap') return Math.hypot(P[15].x - P[16].x, P[15].y - P[16].y) < shW * 0.72;
      if (id === 'tilt') return Math.abs(P[11].y - P[12].y) > shW * 0.15;
      return false;
    });
  }

  drawBackdrop(g) {
    if (this.camOn && this.video.readyState >= 2) {
      const vw = this.video.videoWidth, vh = this.video.videoHeight;
      const sc = H / vh, w = vw * sc, x = (W - w) / 2;
      g.save(); g.translate(x + w, 0); g.scale(-1, 1);
      g.filter = 'brightness(1.14) contrast(1.04)';
      g.drawImage(this.video, 0, 0, w, H);
      g.filter = 'none'; g.restore();

      const top = g.createLinearGradient(0, 0, 0, 145);
      top.addColorStop(0, 'rgba(7,17,30,.58)'); top.addColorStop(1, 'rgba(7,17,30,0)');
      g.fillStyle = top; g.fillRect(0, 0, W, 145);
      const bot = g.createLinearGradient(0, H - 120, 0, H);
      bot.addColorStop(0, 'rgba(7,17,30,0)'); bot.addColorStop(1, 'rgba(7,17,30,.52)');
      g.fillStyle = bot; g.fillRect(0, H - 120, W, 120);

      this.persons.forEach((P, pi) => {
        const col = PCOL[pi % 2];
        g.save(); g.strokeStyle = col; g.globalAlpha = 0.48; g.lineWidth = 3.5; g.lineCap = 'round';
        g.beginPath();
        for (const [a, b] of UPPER_BONES) {
          if ((P[a].v ?? 1) > 0.3 && (P[b].v ?? 1) > 0.3) { g.moveTo(P[a].x, P[a].y); g.lineTo(P[b].x, P[b].y); }
        }
        g.stroke(); g.restore();
      });
    } else {
      const gr = g.createRadialGradient(W / 2, 160, 40, W / 2, H / 2, 760);
      gr.addColorStop(0, '#132A40'); gr.addColorStop(1, '#07111E');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.save(); g.fillStyle = '#E2E8F0'; g.font = '800 30px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(this.loading ? 'AI 웰니스 카메라 인식을 준비하고 있습니다…' : (this.err || '카메라를 연결해 주세요'), W / 2, H / 2);
      g.restore();
    }
  }

  drawHands(g, t = 0) {
    for (const h of this.hands()) {
      const col = PCOL[h.p % 2];
      g.save(); g.translate(h.x, h.y);
      g.shadowColor = col; g.shadowBlur = 16;
      g.beginPath(); g.arc(0, 0, 32, 0, Math.PI * 2);
      g.fillStyle = col + '28'; g.fill();
      g.strokeStyle = col; g.lineWidth = 4; g.stroke();
      g.shadowBlur = 0;
      g.rotate(-t * 1.6);
      g.setLineDash([8, 8]);
      g.beginPath(); g.arc(0, 0, 42, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.stroke();
      g.setLineDash([]);
      g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fillStyle = '#FFFFFF'; g.fill();
      g.restore();
    }
  }
}
