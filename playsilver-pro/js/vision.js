
const BUNDLE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/vision_bundle.mjs';
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

export const W = 1280, H = 720;
const ARM_BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12]];
const JOINT_IDS = [11, 12, 13, 14, 15, 16];
export const PCOL = ['#10B981', '#06B6D4'];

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
    this._smoothAngle = 0;
    this._smoothSym = 96;
    this._prevWrists = null;
    this._motionEma = 0;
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
        this._updateMetrics();
      }
    } else {
      this.persons = [];
    }
  }

  _updateMetrics() {
    if (!this.persons.length) return;
    const P = this.persons[0];
    const calcArmDeg = (sh, el, wr) => {
      if (!sh || !wr) return 0;
      const dx = wr.x - sh.x;
      const dy = wr.y - sh.y;
      const len = Math.hypot(dx, dy);
      if (len < 12) return 0;

      const cosA = Math.max(-1, Math.min(1, dy / len));
      return Math.round((Math.acos(cosA) * 180) / Math.PI);
    };
    const lDeg = calcArmDeg(P[11], P[13], P[15]);
    const rDeg = calcArmDeg(P[12], P[14], P[16]);
    const topDeg = Math.max(lDeg, rDeg);
    this._smoothAngle = this._smoothAngle ? this._smoothAngle * 0.82 + topDeg * 0.18 : topDeg;

    const shW = Math.max(40, Math.abs(P[11].x - P[12].x));
    const shDiff = Math.abs(P[11].y - P[12].y) / shW;
    const armDiff = Math.abs(lDeg - rDeg) / 180;
    const rawSym = Math.max(70, Math.min(100, Math.round(100 - shDiff * 42 - armDiff * 24)));
    this._smoothSym = this._smoothSym * 0.86 + rawSym * 0.14;

    const curW = [P[15].x, P[15].y, P[16].x, P[16].y];
    if (this._prevWrists) {
      const mv = Math.hypot(curW[0] - this._prevWrists[0], curW[1] - this._prevWrists[1]) +
                 Math.hypot(curW[2] - this._prevWrists[2], curW[3] - this._prevWrists[3]);
      this._motionEma = this._motionEma * 0.85 + mv * 0.15;
    }
    this._prevWrists = curW;
  }

  getMetrics() {
    if (!this.persons.length) return { angle: 0, symmetry: 0, rhythm: '대기', active: false };
    const angle = Math.max(0, Math.min(175, Math.round(this._smoothAngle)));
    const symmetry = Math.max(70, Math.min(100, Math.round(this._smoothSym)));
    const rhythm = this._motionEma < 2.2 ? '안정' : this._motionEma < 18 ? '부드러움' : '활발';
    return { angle, symmetry, rhythm, active: true };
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
        out.push({ x, y: this.mapY(y), rawY: y, side, p: pi });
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

  drawSelectTracking(g, t = 0, hoverProg = 0) {
    this.persons.forEach(P => {
      for (const ji of [11, 12, 15, 16]) {
        const pt = P[ji];
        if (!pt || (pt.v ?? 1) < 0.32) continue;
        const y = ji >= 15 ? this.mapY(pt.y) : pt.y;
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
      const col = PCOL[h.p % 2];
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
    this.persons.forEach((P, pi) => {
      const col = PCOL[pi % 2];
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
        g.moveTo(pa.x, a >= 15 ? this.mapY(pa.y) : pa.y);
        g.lineTo(pb.x, b >= 15 ? this.mapY(pb.y) : pb.y);
      }
      g.stroke();
      g.restore();

      for (const ji of JOINT_IDS) {
        const pt = P[ji];
        if (!pt || (pt.v ?? 1) < 0.3) continue;
        const y = ji >= 15 ? this.mapY(pt.y) : pt.y;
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

  drawStretchArc(g, moveId, ok, t = 0) {
    this.persons.forEach((P, pi) => {
      const shL = P[11], shR = P[12];
      if (!shL || !shR) return;
      const cx = (shL.x + shR.x) / 2;
      const shY = (shL.y + shR.y) / 2;
      const shW = Math.max(85, Math.abs(shL.x - shR.x));
      const r = Math.max(118, shW * 1.15);
      const col = ok ? '#34D399' : (pi === 0 ? '#5EEAD4' : '#38BDF8');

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
        this._drawTargetRing(g, Math.max(360, cx - r * 1.25), shY, ok ? '#34D399' : '#FDE68A', ok, t);
        this._drawTargetRing(g, Math.min(W - 80, cx + r * 1.25), shY, ok ? '#34D399' : '#FDE68A', ok, t);
      } else if (moveId === 'clap') {
        g.beginPath();
        g.arc(cx, shY + 10, 56, 0, Math.PI * 2);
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
      const col = PCOL[h.p % 2];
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
