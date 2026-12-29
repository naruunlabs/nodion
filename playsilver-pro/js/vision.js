
import { Crew, liftY } from './crew.js?v=1230a';
const BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/vision_bundle.mjs';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export const W = 1280, H = 720;
const ARM_BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12]];
const JOINT_IDS = [11, 12, 13, 14, 15, 16];
export const PCOL = ['#10B981', '#F59E0B', '#0284C7'];
const GRAY = '#94A3B8', colOf = k => PCOL[k?.c ?? -1] || GRAY;

export class SilverVision {
  constructor(video) {
    this.video = video;
    this.camOn = false;
    this.loading = false;
    this.err = '';
    this.lm = null;
    this.lastVT = -1;
    this.persons = [];
    this.crew = new Crew(2);
    this.np = this.wantPoses();
    this.fake = null;
  }

  mapY(y, k) { return liftY(k, y); }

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
    if (this.fake) this.crew.feed(this.fake(nowMs), nowMs);
    else if (this.camOn && this.lm && this.video.readyState >= 2 && this.video.currentTime !== this.lastVT) {
      this.lastVT = this.video.currentTime;
      this._tunePoses();
      const r = this.lm.detectForVideo(this.video, nowMs);
      const vw = this.video.videoWidth, vh = this.video.videoHeight;
      const sc = H / vh, offX = (W - vw * sc) / 2;
      this.crew.feed((r.landmarks || []).map(L => L.map(p => ({ x: offX + (1 - p.x) * vw * sc, y: p.y * H, v: p.visibility ?? 1 }))), nowMs);
    } else this.crew.tick(nowMs / 1000);
    this.persons = this.crew.list().map(k => k.L);
  }

  wantPoses() { const c = this.crew; return Math.min(4, (c.locked ? Math.max(1, c.team.length) : c.max) + 1); }
  _tunePoses() { const n = this.wantPoses(); if (n !== this.np && this.lm) { this.np = n; this.lm.setOptions({ numPoses: n }); } }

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
        out.push({ x, y: this.mapY(y, P.k), rawY: y, side, p: pi, k: P.k });
      }
    });
    return out;
  }

  poseOf(k, id) {
    const P = k?.L; if (!P) return false;
    const S = k.size, sy = (P[11].y + P[12].y) / 2, reach = k.reach ?? 1, need = reach > 0.15 ? reach * 0.7 : reach - 0.1;
    const a = P[15], b = P[16], up = w => (sy - w.y) / S > need;
    if (id === 'both_up') return up(a) && up(b);
    if (id === 'right_up' || id === 'left_up') return up(a) || up(b);
    if (id === 'open') return Math.abs(a.x - b.x) > S * 1.8;
    if (id === 'shoulder') return [a, b].every(w => [P[11], P[12]].some(s => Math.hypot(w.x - s.x, w.y - s.y) < S * 0.62)) && Math.abs(a.x - b.x) > S * 0.3;
    if (id === 'clap') return Math.hypot(a.x - b.x, a.y - b.y) < S * 0.72 && Math.min(a.y, b.y) < sy + S * 1.35;
    if (id === 'tilt') return Math.abs(P[11].y - P[12].y) > S * 0.15;
    return false;
  }

  drawSelectTracking(g, t = 0, hoverProg = 0) {
    this.persons.forEach(P => {
      for (const ji of [11, 12, 15, 16]) {
        const pt = P[ji];
        if (!pt || (pt.v ?? 1) < 0.32) continue;
        const y = ji >= 15 ? this.mapY(pt.y, P.k) : pt.y;
        g.save();
        g.beginPath(); g.arc(pt.x, y, 10, 0, Math.PI * 2);
        g.fillStyle = 'rgba(52,211,153,0.22)'; g.fill();
        g.beginPath(); g.arc(pt.x, y, 4.5, 0, Math.PI * 2);
        g.fillStyle = '#FFFFFF';
        g.shadowColor = '#34D399'; g.shadowBlur = 12;
        g.fill();
        g.restore();
      }
    });
    for (const h of this.hands()) {
      const col = colOf(h.k);
      const rad = 42 + Math.sin(t * 3) * 1.8;
      g.save(); g.translate(h.x, h.y);
      g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2);
      g.fillStyle = 'rgba(52,211,153,0.08)'; g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.72)'; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.arc(0, 0, rad, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.18, hoverProg));
      g.strokeStyle = col; g.lineWidth = hoverProg > 0.05 ? 4.5 : 3; g.lineCap = 'round';
      g.shadowColor = col; g.shadowBlur = 14; g.stroke();
      g.restore();
    }
  }

  drawBiometricSkeleton(g, t = 0) {
    this.persons.forEach(P => {
      const col = colOf(P.k);
      g.save();
      g.strokeStyle = col;
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.shadowColor = col;
      g.shadowBlur = 12;
      g.globalAlpha = 0.82;
      g.beginPath();
      for (const [a, b] of ARM_BONES) {
        const pa = P[a], pb = P[b];
        if (!pa || !pb || (pa.v ?? 1) < 0.3 || (pb.v ?? 1) < 0.3) continue;
        g.moveTo(pa.x, a >= 15 ? this.mapY(pa.y, P.k) : pa.y);
        g.lineTo(pb.x, b >= 15 ? this.mapY(pb.y, P.k) : pb.y);
      }
      g.stroke();
      g.restore();

      for (const ji of JOINT_IDS) {
        const pt = P[ji];
        if (!pt || (pt.v ?? 1) < 0.3) continue;
        const y = ji >= 15 ? this.mapY(pt.y, P.k) : pt.y;
        const pulse = 1 + Math.sin(t * 4 + ji) * 0.12;
        g.save();
        g.beginPath(); g.arc(pt.x, y, 10 * pulse, 0, Math.PI * 2);
        g.fillStyle = col + '33'; g.fill();
        g.beginPath(); g.arc(pt.x, y, 5, 0, Math.PI * 2);
        g.fillStyle = '#FFFFFF';
        g.strokeStyle = col; g.lineWidth = 2.5;
        g.shadowColor = col; g.shadowBlur = 10;
        g.fill(); g.stroke();
        g.restore();
      }
    });
  }

  drawStretchArc(g, moveId, okOf, t = 0, solo = true) {
    this.persons.forEach(P => {
      const ok = okOf(P.k);
      const shL = P[11], shR = P[12];
      if (!shL || !shR) return;
      const cx = (shL.x + shR.x) / 2;
      const shY = (shL.y + shR.y) / 2;
      const shW = Math.max(solo ? 85 : 50, P.k.size);
      const r = Math.max(solo ? 118 : 70, shW * 1.15);
      const col = ok ? '#34D399' : (solo ? '#5EEAD4' : colOf(P.k));

      g.save();
      g.strokeStyle = col;
      g.globalAlpha = ok ? 0.85 : 0.56;
      g.lineWidth = 2.5;
      g.setLineDash([7, 8]);
      g.lineDashOffset = -t * 24;

      if (moveId === 'both_up' || moveId === 'right_up' || moveId === 'left_up') {
        const arcCy = shY - 12;
        g.beginPath();
        g.arc(cx, arcCy, r, Math.PI * 1.12, Math.PI * 1.88);
        g.stroke();
        g.setLineDash([]);
        const tx = cx, ty = Math.max(115, arcCy - r);
        this._drawTargetRing(g, tx, ty, ok ? '#34D399' : '#FDE68A', ok, t);
      } else if (moveId === 'open') {
        g.beginPath();
        g.moveTo(cx - r * 1.35, shY);
        g.lineTo(cx + r * 1.35, shY);
        g.stroke();
        g.setLineDash([]);
        this._drawTargetRing(g, Math.max(solo ? 360 : 60, cx - r * 1.25), shY, ok ? '#34D399' : '#FDE68A', ok, t);
        this._drawTargetRing(g, Math.min(W - 80, cx + r * 1.25), shY, ok ? '#34D399' : '#FDE68A', ok, t);
      } else if (moveId === 'shoulder') {
        g.setLineDash([]);
        for (const s of [shL, shR]) this._drawTargetRing(g, s.x, s.y, ok ? '#34D399' : '#FDE68A', ok, t);
      } else if (moveId === 'clap') {
        g.beginPath();
        g.arc(cx, shY + 10, solo ? 56 : 42, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        this._drawTargetRing(g, cx, shY + 10, ok ? '#34D399' : '#FDE68A', ok, t);
      } else {
        g.beginPath();
        g.arc(cx, shY + 20, r * 0.9, Math.PI * 1.2, Math.PI * 1.8);
        g.stroke();
        g.setLineDash([]);
      }
      g.restore();
    });
  }

  _drawTargetRing(g, x, y, col, ok, t) {
    const rad = 22 + Math.sin(t * 4.5) * 2.5;
    g.save();
    g.beginPath(); g.arc(x, y, rad + 8, 0, Math.PI * 2);
    g.fillStyle = ok ? 'rgba(52,211,153,0.25)' : 'rgba(253,230,138,0.16)';
    g.fill();
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2);
    g.strokeStyle = col; g.lineWidth = ok ? 5 : 3.5;
    g.shadowColor = col; g.shadowBlur = 18;
    g.stroke();
    g.restore();
  }

  drawHands(g, t = 0) {
    for (const h of this.hands()) {
      const col = colOf(h.k);
      g.save(); g.translate(h.x, h.y);
      g.shadowColor = col; g.shadowBlur = 14;
      g.beginPath(); g.arc(0, 0, 32, 0, Math.PI * 2);
      g.fillStyle = col + '22'; g.fill();
      g.strokeStyle = col; g.lineWidth = 3.5; g.stroke();
      g.shadowBlur = 0;
      g.rotate(-t * 1.4);
      g.setLineDash([7, 7]);
      g.beginPath(); g.arc(0, 0, 42, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2; g.stroke();
      g.setLineDash([]);
      g.beginPath(); g.arc(0, 0, 5.5, 0, Math.PI * 2); g.fillStyle = '#FFFFFF'; g.fill();
      g.restore();
    }
  }
}
