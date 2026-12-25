
const BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/vision_bundle.mjs';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export const W = 1280, H = 720;
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
export const PCOL = ['#38BDF8', '#FB7185'];

export class KidsVision {
  constructor(video) {
    this.video = video;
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
        const raw = (r.landmarks || []).map(L => L.map(p => ({ x: offX + (1 - p.x) * vw * sc, y: p.y * H, v: p.visibility ?? 1 })));

        this.persons = raw.sort((a, b) => ((a[11].x + a[12].x) / 2) - ((b[11].x + b[12].x) / 2));
      }
    } else {
      this.persons = [];
    }
    let move = 0;
    if (this.persons.length) {
      const P = this.persons[0];
      const cx = (P[11].x + P[12].x + P[15].x + P[16].x) / 4;
      const cy = (P[11].y + P[12].y + P[15].y + P[16].y) / 4;
      if (this.prevCenter) move = Math.hypot(cx - this.prevCenter.x, cy - this.prevCenter.y) / Math.max(0.016, dt);
      this.prevCenter = { x: cx, y: cy };
    }
    this.motionEnergy += (move - this.motionEnergy) * Math.min(1, dt * 8);
  }

  get playerCount() { return this.persons.length; }

  hands() {
    const out = [];
    this.persons.forEach((P, pi) => {
      for (const [wi, ii, ei] of [[15, 19, 13], [16, 20, 14]]) {
        const w = P[wi]; if (!w || (w.v ?? 1) < 0.35) continue;
        const idx = P[ii], el = P[ei];
        let x = w.x, y = w.y;
        if (idx && (idx.v ?? 1) > 0.4 && Math.hypot(idx.x - w.x, idx.y - w.y) < 120) {
          x = w.x + (idx.x - w.x) * 0.5; y = w.y + (idx.y - w.y) * 0.5;
        } else if (el) {
          x = w.x + (w.x - el.x) * 0.2; y = w.y + (w.y - el.y) * 0.2;
        }
        out.push({ x, y, p: pi });
      }
    });
    return out;
  }

  bodyX() {
    if (!this.persons.length) return W / 2;
    const P = this.persons[0];
    return (P[11].x + P[12].x) / 2;
  }

  checkAnimalPose(id) {
    if (!this.persons.length) return false;
    return this.persons.some(P => {
      const shY = (P[11].y + P[12].y) / 2, hipY = (P[23].y + P[24].y) / 2;
      const torso = Math.max(40, hipY - shY);
      const lW = P[15], rW = P[16], head = P[0];
      const shW = Math.max(40, Math.abs(P[11].x - P[12].x));
      if (id === 'giraffe') return lW.y < head.y && rW.y < head.y;
      if (id === 'eagle') return Math.abs(lW.y - shY) < torso * 0.65 && Math.abs(rW.y - shY) < torso * 0.65 && Math.abs(lW.x - rW.x) > shW * 2.0;
      if (id === 'heart') return lW.y < head.y + torso * 0.3 && rW.y < head.y + torso * 0.3 && Math.hypot(lW.x - rW.x, lW.y - rW.y) < shW * 1.15;
      if (id === 'frog') return hipY > H * 0.54 || (lW.y > hipY - torso * 0.1 && rW.y > hipY - torso * 0.1);
      if (id === 'tree') return (lW.y < head.y) !== (rW.y < head.y);
      return false;
    });
  }

  drawBackdrop(g) {
    if (this.camOn && this.video.readyState >= 2) {
      const vw = this.video.videoWidth, vh = this.video.videoHeight;
      const sc = H / vh, w = vw * sc, x = (W - w) / 2;
      g.save(); g.translate(x + w, 0); g.scale(-1, 1);
      g.filter = 'brightness(1.16) contrast(1.04) saturate(1.06)';
      g.drawImage(this.video, 0, 0, w, H);
      g.filter = 'none'; g.restore();

      const top = g.createLinearGradient(0, 0, 0, 140);
      top.addColorStop(0, 'rgba(8,22,40,.46)'); top.addColorStop(1, 'rgba(8,22,40,0)');
      g.fillStyle = top; g.fillRect(0, 0, W, 140);
      const bot = g.createLinearGradient(0, H - 110, 0, H);
      bot.addColorStop(0, 'rgba(8,22,40,0)'); bot.addColorStop(1, 'rgba(8,22,40,.46)');
      g.fillStyle = bot; g.fillRect(0, H - 110, W, 110);

      this.persons.forEach((P, pi) => {
        g.save();
        g.strokeStyle = PCOL[pi % 2]; g.globalAlpha = 0.5; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath();
        for (const [a, b] of BONES) {
          if ((P[a].v ?? 1) > 0.35 && (P[b].v ?? 1) > 0.35) { g.moveTo(P[a].x, P[a].y); g.lineTo(P[b].x, P[b].y); }
        }
        g.stroke(); g.restore();
      });
    } else {
      const gr = g.createRadialGradient(W / 2, 180, 40, W / 2, H / 2, 760);
      gr.addColorStop(0, '#173A5E'); gr.addColorStop(1, '#071426');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.save(); g.fillStyle = '#FFFFFF'; g.font = '900 32px "Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(this.loading ? 'AI 카메라 인식을 준비하고 있어요…' : (this.err || '카메라를 연결해 주세요'), W / 2, H / 2);
      g.restore();
    }
  }

  drawBones(g) {
    this.persons.forEach((p,i)=>{
      g.save();g.strokeStyle=PCOL[i%2];g.lineCap='round';g.lineWidth=4;g.shadowColor=g.strokeStyle;g.shadowBlur=8;
      const dots=new Set();
      for(const [a,b] of BONES){
        if((p[a]?.v??0)<.45 || (p[b]?.v??0)<.45)continue;
        g.beginPath();g.moveTo(p[a].x,p[a].y);g.lineTo(p[b].x,p[b].y);g.stroke();dots.add(a);dots.add(b);
      }
      g.fillStyle='white';
      for(const j of dots){g.beginPath();g.arc(p[j].x,p[j].y,5,0,Math.PI*2);g.fill();g.stroke();}
      g.restore();
    });
  }

  drawHands(g, t = 0) {
    for (const h of this.hands()) {
      const col = PCOL[h.p % 2];
      g.save(); g.translate(h.x, h.y);
      g.beginPath(); g.arc(0, 0, 34, 0, Math.PI * 2);
      g.fillStyle = col + '33'; g.fill();
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 4; g.stroke();
      g.rotate(t * 2.2);
      g.setLineDash([10, 8]);
      g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2);
      g.strokeStyle = col; g.lineWidth = 3; g.stroke();
      g.setLineDash([]);
      g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fillStyle = '#FFFFFF'; g.fill();
      g.restore();
    }
  }
}
