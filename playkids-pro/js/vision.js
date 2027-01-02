
import { Crew } from './crew.js?v=0102b';
const BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/vision_bundle.mjs';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export const W = 1280, H = 720;
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
export const PCOL = ['#38BDF8', '#FB7185', '#FACC15'];
const GRAY = '#94A3B8', colOf = P => PCOL[P.k?.c ?? -1] || GRAY;

export class KidsVision {
  constructor(video) {
    this.video = video;
    this.camOn = false;
    this.loading = false;
    this.err = '';
    this.lm = null;
    this.lastVT = -1;
    this.persons = [];
    this.crew = new Crew(3);
    this.people = 0;
    this.np = this.wantPoses();
    this.fake = null;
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
          this.lm = await PoseLandmarker.createFromOptions(vision, { baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' }, runningMode: 'VIDEO', numPoses: this.np });
        } catch (e) {
          this.lm = await PoseLandmarker.createFromOptions(vision, { baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: this.np });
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
    if (this.fake) { this.crew.feed(this.fake(nowMs), nowMs); this.persons = this.crew.list().map(k => k.L); return; }
    if (this.camOn && this.lm && this.video.readyState >= 2) {
      if (this.video.currentTime !== this.lastVT) {
        this.lastVT = this.video.currentTime;
        this._tunePoses();
        const r = this.lm.detectForVideo(this.video, nowMs);
        const vw = this.video.videoWidth, vh = this.video.videoHeight;
        const sc = H / vh, offX = (W - vw * sc) / 2;
        const raw = (r.landmarks || []).map(L => L.map(p => ({ x: offX + (1 - p.x) * vw * sc, y: p.y * H, v: p.visibility ?? 1 })));
        this.crew.feed(raw, nowMs);
      } else this.crew.tick(nowMs / 1000);
    } else this.crew.tick(nowMs / 1000);
    this.persons = this.crew.list().map(k => k.L);
  }

  wantPoses() { const c = this.crew; return Math.min(4, (c.locked ? Math.max(1, c.team.length) : c.max) + 1); }
  _tunePoses() { const n = this.wantPoses(); if (n !== this.np && this.lm) { this.np = n; this.lm.setOptions({ numPoses: n }); } }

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
        out.push({ x, y, p: pi, k: P.k });
      }
    });
    return out;
  }

  poseOf(k, id) {
    const P = k?.L; if (!P) return false;
    const shY = (P[11].y + P[12].y) / 2, hipY = (P[23].y + P[24].y) / 2, torso = Math.max(40, hipY - shY), S = k.size;
    const a = P[15], b = P[16], nose = P[0];
    if (id === 'giraffe') return a.y < nose.y && b.y < nose.y;
    if (id === 'eagle') return Math.abs(a.y - shY) < S * 0.75 && Math.abs(b.y - shY) < S * 0.75 && Math.abs(a.x - b.x) > S * 2.2;
    if (id === 'heart') return a.y < nose.y - S * 0.1 && b.y < nose.y - S * 0.1 && Math.hypot(a.x - b.x, a.y - b.y) < S * 1.15;
    if (id === 'frog') { const top = Math.min(...k.tops.map(q => q[1])); return shY - top > S * 0.45; }
    if (id === 'tree') return (a.y < nose.y) !== (b.y < nose.y);
    if (id === 'waist') return Math.abs(a.y - hipY) < torso * 0.4 && Math.abs(b.y - hipY) < torso * 0.4 && Math.abs(P[13].x - P[14].x) > Math.abs(a.x - b.x) + S * 0.25;

    if (id === 'O') return a.y < nose.y && b.y < nose.y && Math.abs(a.x - b.x) < S * 1.9;
    if (id === 'X') {
      const lvl = [a, b].every(w => w.y > nose.y + S * 0.2 && w.y < shY + S * 1.05), crossed = (a.x - b.x) * (P[11].x - P[12].x) < 0;
      const up = [[a, P[13]], [b, P[14]]].every(([w, e]) => w.y < e.y + S * 0.12);
      return lvl && up && Math.abs(a.x - b.x) < S * (crossed ? 1.7 : 0.7);
    }
    return false;
  }

  drawBones(g) {
    for (const p of this.persons) {
      g.save(); g.lineCap = 'round'; g.globalAlpha = 0.5;
      for (const [w, col] of [[9, '#FFFFFF'], [5, colOf(p)]]) {
        g.lineWidth = w; g.strokeStyle = col; g.beginPath();
        for (const [a, b] of BONES) { if ((p[a]?.v ?? 0) < 0.45 || (p[b]?.v ?? 0) < 0.45) continue; g.moveTo(p[a].x, p[a].y); g.lineTo(p[b].x, p[b].y); }
        g.stroke();
      }
      g.restore();
    }
  }

  drawHands(g, t = 0) {
    for (const h of this.hands()) {
      g.save(); g.translate(h.x, h.y); const s = 1 + Math.sin(t * 4) * 0.04; g.scale(s, s);
      g.shadowColor = '#14223b55'; g.shadowBlur = 12; g.shadowOffsetY = 4;
      g.beginPath(); g.arc(0, 0, 36, 0, Math.PI * 2); g.fillStyle = '#FFFEF6'; g.fill(); g.shadowColor = 'transparent';
      g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fillStyle = PCOL[h.k?.c ?? -1] || '#FF9838'; g.fill();
      g.fillStyle = '#FFFEF6';
      g.beginPath(); g.ellipse(0, 8, 12, 10, 0, 0, Math.PI * 2); g.fill();
      for (const [x, y] of [[-15, -3], [-6, -13], [6, -13], [15, -3]]) { g.beginPath(); g.ellipse(x, y, 4.6, 6, x * 0.03, 0, Math.PI * 2); g.fill(); }
      g.restore();
    }
  }
}
