

import { W, H } from './vision.js';
import { speak, sfx } from './voice.js';

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

export function drawGlassTopHud(g, { sub, title, rightLabel, rightVal, progress = null, who = '' }) {
  const x = 28, y = 18, w = W - 56, h = 68;
  g.save();
  rr(g, x, y, w, h, 20);
  g.fillStyle = 'rgba(13,25,40,.8)'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; g.stroke();

  g.fillStyle = '#FFFFFF'; g.font = '900 18px Archivo,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText('NARUUN PLAY SILVER', x + 22, y + 32);
  g.beginPath(); g.arc(x + 28, y + 50, 4.5, 0, Math.PI * 2); g.fillStyle = '#2DD4BF'; g.fill();
  g.fillStyle = '#94A3B8'; g.font = '700 12px Archivo,"Noto Sans KR",sans-serif';
  g.fillText(`LIVE · AI TRACKING${who ? '  |  ' + who : ''}`, x + 39, y + 54);

  g.textAlign = 'center';
  g.fillStyle = '#5EEAD4'; g.font = '800 12px Archivo,"Noto Sans KR",sans-serif';
  g.fillText(sub, W / 2, y + 25);
  g.fillStyle = '#FFFFFF'; g.font = '900 22px "Noto Sans KR",sans-serif';
  g.fillText(title, W / 2, y + 54);

  if (rightVal) {
    g.textAlign = 'right';
    g.fillStyle = '#94A3B8'; g.font = '700 12px Archivo,"Noto Sans KR",sans-serif';
    g.fillText(rightLabel || 'PROGRESS', x + w - 24, y + 25);
    g.fillStyle = '#FBBF24'; g.font = '900 26px Archivo,"Noto Sans KR",sans-serif';
    g.fillText(rightVal, x + w - 24, y + 55);
  }
  if (progress != null) {
    rr(g, x + 22, y + h - 5, w - 44, 4, 2); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill();
    rr(g, x + 22, y + h - 5, (w - 44) * Math.max(0, Math.min(1, progress)), 4, 2);
    const pg = g.createLinearGradient(x, 0, x + w, 0); pg.addColorStop(0, '#2DD4BF'); pg.addColorStop(1, '#FBBF24');
    g.fillStyle = pg; g.fill();
  }
  g.restore();
}

function bottomCue(g, text, accent = '#2DD4BF') {
  g.save(); g.font = '800 21px "Noto Sans KR",sans-serif';
  const tw = Math.min(W - 120, g.measureText(text).width + 52), th = 46;
  const y = H - 96;
  rr(g, W / 2 - tw / 2, y - th / 2, tw, th, 999);
  g.fillStyle = 'rgba(13,25,40,.84)'; g.fill();
  g.strokeStyle = accent; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#F8FAFC'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, W / 2, y + 1); g.restore();
}

class MintRipples {
  constructor() { this.a = []; }
  add(x, y, col = '#2DD4BF', r = 135) { this.a.push({ x, y, col, r, t: 0 }); }
  update(dt) { for (const q of this.a) q.t += dt; this.a = this.a.filter(q => q.t < 0.65); }
  draw(g) {
    for (const q of this.a) {
      const p = q.t / 0.65;
      g.save(); g.globalAlpha = 1 - p;
      g.beginPath(); g.arc(q.x, q.y, q.r * (0.35 + 0.85 * p), 0, Math.PI * 2);
      g.strokeStyle = q.col; g.lineWidth = 8 * (1 - p) + 2; g.stroke();
      g.restore();
    }
  }
}

function drawModernFood(g, id, x, y, r) {
  g.save(); g.translate(x, y);
  if (id === 'apple') {
    const gr = g.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 0.82);
    gr.addColorStop(0, '#FDA4AF'); gr.addColorStop(0.55, '#F43F5E'); gr.addColorStop(1, '#BE123C');
    g.fillStyle = gr;
    g.beginPath(); g.arc(-r * 0.18, r * 0.05, r * 0.5, 0, Math.PI * 2); g.arc(r * 0.18, r * 0.05, r * 0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#34D399'; g.beginPath(); g.ellipse(r * 0.22, -r * 0.52, r * 0.24, r * 0.11, -0.45, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-r * 0.26, -r * 0.18, r * 0.15, r * 0.08, -0.6, 0, Math.PI * 2); g.fill();
  } else if (id === 'orange') {
    const gr = g.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 0.78);
    gr.addColorStop(0, '#FDE68A'); gr.addColorStop(0.5, '#FB923C'); gr.addColorStop(1, '#EA580C');
    g.fillStyle = gr; g.beginPath(); g.arc(0, r * 0.04, r * 0.64, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#22C55E'; g.beginPath(); g.ellipse(r * 0.2, -r * 0.6, r * 0.24, r * 0.11, -0.35, 0, Math.PI * 2); g.fill();
  } else if (id === 'grape') {
    g.fillStyle = '#22C55E'; g.beginPath(); g.ellipse(0, -r * 0.52, r * 0.24, r * 0.11, 0, 0, Math.PI * 2); g.fill();
    for (const [px, py] of [[-0.25, -0.2], [0, -0.22], [0.25, -0.2], [-0.32, 0.06], [-0.1, 0.06], [0.12, 0.06], [0.32, 0.06], [-0.16, 0.3], [0.06, 0.3], [0.2, 0.28], [0, 0.5]]) {
      const gx = px * r, gy = py * r, br = r * 0.19;
      g.fillStyle = '#A3E635'; g.beginPath(); g.arc(gx, gy, br, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#4D7C0F'; g.lineWidth = 1.5; g.stroke();
    }
  } else if (id === 'berry') {
    for (const [bx, by, br] of [[-0.24, 0.14, 0.36], [0.24, 0.14, 0.36], [0, -0.18, 0.38]]) {
      const gr = g.createRadialGradient(bx * r - 5, by * r - 5, 2, bx * r, by * r, br * r);
      gr.addColorStop(0, '#93C5FD'); gr.addColorStop(0.55, '#3B82F6'); gr.addColorStop(1, '#1D4ED8');
      g.fillStyle = gr; g.beginPath(); g.arc(bx * r, by * r, br * r, 0, Math.PI * 2); g.fill();
    }
  } else if (id === 'milk') {

    rr(g, -r * 0.42, -r * 0.34, r * 0.84, r * 0.92, 10); g.fillStyle = '#F8FAFC'; g.fill();
    g.strokeStyle = '#38BDF8'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#38BDF8'; g.fillRect(-r * 0.42, -r * 0.06, r * 0.84, r * 0.32);
    g.fillStyle = '#E0F2FE'; g.beginPath(); g.moveTo(-r * 0.42, -r * 0.34); g.lineTo(0, -r * 0.66); g.lineTo(r * 0.42, -r * 0.34); g.closePath(); g.fill(); g.stroke();
  } else if (id === 'bread') {

    rr(g, -r * 0.56, -r * 0.24, r * 1.12, r * 0.78, 14); g.fillStyle = '#FDE68A'; g.fill();
    g.strokeStyle = '#D97706'; g.lineWidth = 5; g.stroke();
    g.beginPath(); g.arc(-r * 0.26, -r * 0.24, r * 0.34, Math.PI, 0); g.arc(r * 0.26, -r * 0.24, r * 0.34, Math.PI, 0);
    g.fillStyle = '#FEF3C7'; g.fill(); g.stroke();
  } else if (id === 'egg') {
    for (const [ex, ey] of [[-0.28, 0.14], [0.28, 0.14], [0, -0.14]]) {
      g.fillStyle = '#FDE68A'; g.beginPath(); g.ellipse(ex * r, ey * r, r * 0.26, r * 0.34, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#F59E0B'; g.lineWidth = 2.5; g.stroke();
    }
  } else if (id === 'broccoli') {
    rr(g, -r * 0.16, r * 0.1, r * 0.32, r * 0.48, 8); g.fillStyle = '#86EFAC'; g.fill();
    g.fillStyle = '#16A34A';
    for (const [cx, cy, cr] of [[-0.32, -0.05, 0.28], [0.32, -0.05, 0.28], [0, -0.26, 0.32], [-0.14, 0.02, 0.24], [0.14, 0.02, 0.24]]) {
      g.beginPath(); g.arc(cx * r, cy * r, cr * r, 0, Math.PI * 2); g.fill();
    }
  } else {

    const gr = g.createLinearGradient(0, -r * 0.32, 0, r * 0.32);
    gr.addColorStop(0, '#38BDF8'); gr.addColorStop(0.5, '#93C5FD'); gr.addColorStop(1, '#E2E8F0');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(-r * 0.08, 0, r * 0.58, r * 0.26, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(r * 0.44, 0); g.lineTo(r * 0.76, -r * 0.24); g.lineTo(r * 0.68, 0); g.lineTo(r * 0.76, r * 0.24); g.closePath(); g.fill();
    g.fillStyle = '#0F172A'; g.beginPath(); g.arc(-r * 0.42, -r * 0.03, r * 0.055, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

export const SILVER_GAMES = [
  {
    id: 'harvest',
    en: 'UPPER MOBILITY',
    name: '싱그러운 과일 따기',
    domain: '신체 · 상지 모빌리티',
    color: '#2DD4BF',
    desc: '좌우로 뻗어 신선한 과일 버블을 터치'
  },
  {
    id: 'market',
    en: 'MEMORY CARE',
    name: '오늘의 장보기',
    domain: '인지 · 단기기억 케어',
    color: '#38BDF8',
    desc: '기억한 오늘의 식재료를 골라 담기'
  },
  {
    id: 'lantern',
    en: 'BRAIN LIGHTS',
    name: '기억의 불빛',
    domain: '인지 · 순서 기억 반응',
    color: '#FBBF24',
    desc: '4색 라이트 패드 순서대로 터치'
  },
  {
    id: 'stretch',
    en: 'DAILY STRETCH',
    name: '데일리 활력 체조',
    domain: '신체 · 상체 스트레칭',
    color: '#34D399',
    desc: '원형 링 가이드와 함께 6동작 체조'
  }
];

function createHarvest({ speed, vision, who }) {
  const FRUITS = [
    { id: 'apple',  name: '사과',   col: '#FB7185' },
    { id: 'orange', name: '오렌지', col: '#FB923C' },
    { id: 'grape',  name: '청포도', col: '#A3E635' },
    { id: 'berry',  name: '블루베리', col: '#60A5FA' }
  ];
  const TOTAL = 8, HOLD = speed === 'slow' ? 0.45 : 0.35;
  const rip = new MintRipples();
  let picked = 0, cur = null, idleT = 0, hintOn = false, msg = '', msgT = 0, done = false;

  function nextFruit() {
    if (picked >= TOTAL) { done = true; sfx.clap(); return; }
    const f = FRUITS[picked % FRUITS.length];
    const isLeft = picked % 2 === 0;
    const x = isLeft ? 250 + Math.random() * 240 : 790 + Math.random() * 240;
    const y = 215 + (picked % 3) * 90;
    cur = { f, x, y, r: 80, hover: 0, side: isLeft ? '왼손' : '오른손' };
    idleT = 0; hintOn = false;
    speak(`${cur.side}을 천천히 뻗어 ${f.name}를 터치해 보세요.`, { priority: true });
  }
  nextFruit();

  return {
    get done() { return done; },
    hint() { hintOn = true; sfx.hint(); speak(`빛나는 ${cur.f.name}에 손을 올려 보세요.`, { priority: true }); },
    skip() { picked++; nextFruit(); },
    update(dt) {
      if (done || !cur) return;
      rip.update(dt); idleT += dt; msgT = Math.max(0, msgT - dt);
      if (idleT > 5.5 && !hintOn) { hintOn = true; sfx.hint(); }
      const hit = vision.hands().some(h => Math.hypot(h.x - cur.x, h.y - cur.y) < cur.r + 50);
      if (hit) {
        cur.hover += dt;
        if (cur.hover >= HOLD) {
          rip.add(cur.x, cur.y, cur.f.col, 140);
          picked++; sfx.ok();
          msg = `참 잘하셨습니다 · ${cur.f.name} 완료 (${picked}/${TOTAL})`; msgT = 1.6;
          speak('참 잘하셨습니다.', { priority: true });
          nextFruit();
        }
      } else cur.hover = Math.max(0, cur.hover - dt);
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      if (!cur) return;
      drawGlassTopHud(g, { sub: 'UPPER BODY MOBILITY', title: `${cur.side}으로 ${cur.f.name} 터치`, rightLabel: 'REPS', rightVal: `${picked} / ${TOTAL}`, progress: picked / TOTAL, who });
      const y = cur.y + Math.sin(t * 2.4) * 6;
      g.save();
      if (hintOn) {
        g.beginPath(); g.arc(cur.x, y, cur.r + 22 + Math.sin(t * 5) * 7, 0, Math.PI * 2);
        g.strokeStyle = '#FBBF24'; g.lineWidth = 7; g.stroke();
      }
      g.shadowColor = cur.f.col; g.shadowBlur = 26;
      g.beginPath(); g.arc(cur.x, y, cur.r, 0, Math.PI * 2);
      g.fillStyle = 'rgba(13,25,40,.82)'; g.fill(); g.shadowBlur = 0;
      g.strokeStyle = cur.f.col; g.lineWidth = 5; g.stroke();
      if (cur.hover > 0) {
        g.beginPath(); g.arc(cur.x, y, cur.r + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (cur.hover / HOLD));
        g.strokeStyle = '#2DD4BF'; g.lineWidth = 10; g.stroke();
      }
      drawModernFood(g, cur.f.id, cur.x, y - 10, cur.r * 0.62);
      g.font = '900 22px "Noto Sans KR",sans-serif'; g.fillStyle = '#FFFFFF'; g.textAlign = 'center';
      g.fillText(cur.f.name, cur.x, y + cur.r - 20);
      g.restore();

      rip.draw(g);
      bottomCue(g, msgT > 0 ? msg : '무리하지 마시고 편안한 높이까지 팔을 뻗어 보세요', msgT > 0 ? '#2DD4BF' : 'rgba(255,255,255,.25)');
      vision.drawHands(g, t);
    },
    result() {
      return {
        summary: `싱그러운 과일 ${picked}개 수확 완료 (상지 교차 모빌리티)`,
        detail: `상지 가동범위 · 좌우 교차 운동 ${picked}회 완료`
      };
    }
  };
}

function createMarket({ speed, vision, who }) {
  const GOODS = [
    { id: 'apple',    name: '사과' },
    { id: 'milk',     name: '우유' },
    { id: 'bread',    name: '식빵' },
    { id: 'egg',      name: '달걀' },
    { id: 'broccoli', name: '브로콜리' },
    { id: 'fish',     name: '고등어' }
  ];
  const ROUNDS = 3, needN = speed === 'brisk' ? 3 : 2, showSec = speed === 'slow' ? 5.5 : 4.2;
  const rip = new MintRipples();
  let round = 0, phase = 'memorize', phaseT = 0, targets = [], found = new Set(), items = [], hintOn = false, msg = '', msgT = 0, done = false, totalFound = 0;

  function setupRound() {
    if (round >= ROUNDS) { done = true; sfx.clap(); return; }
    targets = [...GOODS].sort(() => Math.random() - 0.5).slice(0, needN);
    found = new Set(); hintOn = false; phase = 'memorize'; phaseT = showSec;
    items = GOODS.map((g2, i) => ({ ...g2, x: 245 + (i % 3) * 395, y: i < 3 ? 265 : 475, hover: 0 }));
    const names = targets.map(t => t.name).join(', ');
    speak(`오늘의 장보기입니다. ${names}를 기억해 두세요.`, { priority: true });
  }
  setupRound();

  return {
    get done() { return done; },
    hint() {
      hintOn = true; sfx.hint();
      const left = targets.filter(t => !found.has(t.id)).map(t => t.name).join(', ');
      speak(`오늘 찾을 품목은 ${left}입니다.`, { priority: true });
    },
    skip() { round++; setupRound(); },
    update(dt) {
      if (done) return;
      rip.update(dt); msgT = Math.max(0, msgT - dt);
      if (phase === 'memorize') {
        phaseT -= dt;
        if (phaseT <= 0) { phase = 'shop'; speak('이제 기억하신 품목에 손을 올려 담아 보세요.', { priority: true }); }
        return;
      }
      const hs = vision.hands();
      for (const it of items) {
        if (found.has(it.id)) continue;
        const hit = hs.some(h => Math.abs(h.x - it.x) < 130 && Math.abs(h.y - it.y) < 82);
        if (hit) {
          it.hover += dt;
          if (it.hover >= 0.72) {
            it.hover = 0;
            if (targets.some(t => t.id === it.id)) {
              found.add(it.id); totalFound++; sfx.ok(); rip.add(it.x, it.y, '#2DD4BF', 140);
              msg = `✓ ${it.name} 담기 완료!`; msgT = 1.6;
              speak(`${it.name}, 잘 고르셨습니다.`, { priority: true });
              if (found.size >= targets.length) { round++; setupRound(); return; }
            } else {
              sfx.gentle();
              msg = `${it.name} 말고, 아까 기억하신 품목을 찾아볼까요?`; msgT = 2.0;
              speak(`${it.name} 말고 다른 품목을 찾아볼까요?`, { priority: true });
            }
          }
        } else it.hover = Math.max(0, it.hover - dt * 1.5);
      }
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      drawGlassTopHud(g, {
        sub: 'MEMORY CARE · SMART MART',
        title: phase === 'memorize' ? '오늘 살 품목을 기억해 주세요' : `장바구니 담기 (${found.size}/${targets.length})${hintOn ? ' · 힌트: ' + targets.map(x => x.name).join(', ') : ''}`,
        rightLabel: 'ROUND', rightVal: `${Math.min(round + 1, ROUNDS)} / ${ROUNDS}`,
        progress: (round + found.size / targets.length) / ROUNDS, who
      });

      if (phase === 'memorize') {
        rr(g, W / 2 - 420, 170, 840, 380, 28);
        g.fillStyle = 'rgba(13,25,40,.88)'; g.fill();
        g.strokeStyle = '#2DD4BF'; g.lineWidth = 3; g.stroke();
        targets.forEach((tg, i) => {
          const cx = W / 2 + (i - (targets.length - 1) / 2) * 265;
          rr(g, cx - 105, 225, 210, 240, 22); g.fillStyle = 'rgba(255,255,255,.07)'; g.fill();
          g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1.5; g.stroke();
          drawModernFood(g, tg.id, cx, 320, 74);
          g.font = '900 34px "Noto Sans KR",sans-serif'; g.fillStyle = '#FFFFFF'; g.textAlign = 'center';
          g.fillText(tg.name, cx, 434);
        });
        bottomCue(g, `${Math.ceil(phaseT)}초 뒤에 품목 선택 화면이 열립니다`, '#FBBF24');
        return;
      }

      for (const it of items) {
        const isDone = found.has(it.id), isTarget = targets.some(x => x.id === it.id);
        g.save();
        rr(g, it.x - 138, it.y - 80, 276, 160, 22);
        g.fillStyle = isDone ? 'rgba(45,212,191,.28)' : 'rgba(13,25,40,.82)'; g.fill();
        g.strokeStyle = isDone ? '#2DD4BF' : (hintOn && isTarget ? '#FBBF24' : 'rgba(255,255,255,.2)');
        g.lineWidth = (hintOn && isTarget) ? 6 : 2.5; g.stroke();
        if (it.hover > 0 && !isDone) {
          rr(g, it.x - 120, it.y + 58, 240 * (it.hover / 0.72), 10, 5);
          g.fillStyle = '#2DD4BF'; g.fill();
        }
        drawModernFood(g, it.id, it.x - 58, it.y - 4, 48);
        g.font = '900 30px "Noto Sans KR",sans-serif'; g.fillStyle = isDone ? '#5EEAD4' : '#FFFFFF'; g.textAlign = 'left'; g.textBaseline = 'middle';
        g.fillText(isDone ? `${it.name} ✓` : it.name, it.x + 8, it.y - 4);
        g.restore();
      }
      rip.draw(g);
      bottomCue(g, msgT > 0 ? msg : '기억해 둔 품목 카드 위에 손을 잠시 올려 담아 보세요', msgT > 0 ? '#2DD4BF' : 'rgba(255,255,255,.25)');
      vision.drawHands(g, t);
    },
    result() {
      return {
        summary: `오늘의 장보기 ${ROUNDS}회 완료 (총 ${totalFound}품목)`,
        detail: `단기기억 · 선택적 주의 케어 ${ROUNDS}회 완료`
      };
    }
  };
}

function createLantern({ speed, vision, who }) {
  const PADS = [
    { id: 0, num: '1', title: '코랄',   col: '#FB7185', x: 240, y: 410 },
    { id: 1, num: '2', title: '앰버',   col: '#FBBF24', x: 500, y: 245 },
    { id: 2, num: '3', title: '민트',   col: '#2DD4BF', x: 780, y: 245 },
    { id: 3, num: '4', title: '스카이', col: '#38BDF8', x: 1040, y: 410 }
  ];
  const STAGES = [2, 3, 3], stepSec = speed === 'slow' ? 1.2 : 0.9;
  const rip = new MintRipples();
  let stage = 0, seq = [], showIdx = 0, showT = 0, phase = 'show', inputIdx = 0, hovers = [0, 0, 0, 0], lit = -1, hintOn = false, msg = '', msgT = 0, done = false;

  function startStage() {
    if (stage >= STAGES.length) { done = true; sfx.clap(); return; }
    seq = [];
    for (let i = 0; i < STAGES[stage]; i++) {
      let n = Math.floor(Math.random() * 4);
      if (i > 0 && n === seq[i - 1]) n = (n + 1) % 4;
      seq.push(n);
    }
    phase = 'show'; showIdx = 0; showT = 0.8; inputIdx = 0; hintOn = false; lit = -1;
    speak(`${stage + 1}단계, 빛나는 불빛 순서를 잘 보아 주세요.`, { priority: true });
  }
  startStage();

  return {
    get done() { return done; },
    hint() {
      if (phase !== 'input') return;
      hintOn = true; sfx.hint();
      const target = PADS[seq[inputIdx]];
      speak(`다음은 ${target.num}번 불빛 차례입니다.`, { priority: true });
    },
    skip() { stage++; startStage(); },
    update(dt) {
      if (done) return;
      rip.update(dt); msgT = Math.max(0, msgT - dt);
      if (phase === 'show') {
        showT -= dt;
        if (showT <= 0) {
          if (showIdx < seq.length) { lit = seq[showIdx]; sfx.chime(lit); showIdx++; showT = stepSec; }
          else { lit = -1; phase = 'input'; speak('이제 순서대로 불빛을 터치해 보세요.', { priority: true }); }
        }
        return;
      }
      const hs = vision.hands();
      PADS.forEach((P, i) => {
        const hit = hs.some(h => Math.hypot(h.x - P.x, h.y - P.y) < 96);
        if (hit) {
          hovers[i] += dt;
          if (hovers[i] >= 0.62) {
            hovers[i] = 0;
            if (i === seq[inputIdx]) {
              lit = i; sfx.chime(i); rip.add(P.x, P.y, P.col, 130); inputIdx++; hintOn = false;
              msg = `✓ ${P.num}번 불빛 성공!`; msgT = 1.0;
              if (inputIdx >= seq.length) {
                stage++; sfx.ok(); speak('훌륭하십니다. 순서를 모두 기억하셨습니다.', { priority: true });
                startStage();
              }
            } else {
              sfx.gentle(); hintOn = true;
              const tg = PADS[seq[inputIdx]];
              msg = `괜찮습니다 · 빛나는 ${tg.num}번 패드를 터치해 보세요`; msgT = 1.9;
              speak(`빛나는 ${tg.num}번 불빛을 눌러 보세요.`, { priority: true });
            }
          }
        } else hovers[i] = Math.max(0, hovers[i] - dt * 1.5);
      });
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      drawGlassTopHud(g, {
        sub: 'COGNITIVE · SEQUENCE LIGHTS',
        title: phase === 'show' ? '불빛이 켜지는 순서를 보아 주세요' : `순서대로 불빛 터치 (${inputIdx} / ${seq.length})`,
        rightLabel: 'STAGE', rightVal: `${Math.min(stage + 1, STAGES.length)} / ${STAGES.length}`,
        progress: stage / STAGES.length, who
      });

      g.save(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2.5; g.setLineDash([8, 10]);
      g.beginPath(); g.moveTo(PADS[0].x, PADS[0].y); g.quadraticCurveTo(W / 2, 110, PADS[3].x, PADS[3].y); g.stroke();
      g.setLineDash([]); g.restore();

      PADS.forEach((P, i) => {
        const active = lit === i, isHint = phase === 'input' && hintOn && seq[inputIdx] === i;
        g.save(); g.translate(P.x, P.y);
        if (active || isHint) { g.shadowColor = P.col; g.shadowBlur = 44; }
        g.beginPath(); g.arc(0, 0, 74, 0, Math.PI * 2);
        g.fillStyle = active ? P.col : 'rgba(13,25,40,.72)'; g.fill(); g.shadowBlur = 0;
        g.strokeStyle = isHint ? '#FFFFFF' : P.col; g.lineWidth = (active || isHint) ? 7 : 4; g.stroke();

        g.beginPath(); g.arc(0, 0, 88, 0, Math.PI * 2);
        g.strokeStyle = P.col + (active || isHint ? 'AA' : '44'); g.lineWidth = 2.5; g.stroke();
        if (phase === 'input' && hovers[i] > 0) {
          g.beginPath(); g.arc(0, 0, 88, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (hovers[i] / 0.62));
          g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.stroke();
        }
        g.font = '900 44px Archivo,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = active ? '#07111E' : '#FFFFFF';
        g.fillText(P.num, 0, -4);
        g.font = '800 16px "Noto Sans KR",sans-serif';
        g.fillStyle = active ? '#07111E' : P.col;
        g.fillText(P.title, 0, 32);
        g.restore();
      });

      rip.draw(g);
      bottomCue(g, msgT > 0 ? msg : (phase === 'show' ? '잠시 눈으로 불빛 순서를 따라가 보세요' : '기억하신 순서대로 빛나는 패드에 손을 올려 보세요'), '#FBBF24');
      if (phase === 'input') vision.drawHands(g, t);
    },
    result() {
      return {
        summary: `기억의 불빛 ${STAGES.length}단계 순서 기억 완료`,
        detail: `작업기억 · 순서 인지 ${STAGES.length}단계 완료`
      };
    }
  };
}

function drawMiniPostureIcon(g, id, cx, cy, t) {
  const ph = (Math.sin(t * 2.4) + 1) / 2;
  g.save(); g.translate(cx, cy);
  g.strokeStyle = '#E2E8F0'; g.fillStyle = '#E2E8F0'; g.lineCap = 'round'; g.lineWidth = 7;
  g.beginPath(); g.arc(0, -24, 9, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 18); g.stroke();
  if (id === 'both_up') {
    const up = 12 + ph * 22;
    g.beginPath(); g.moveTo(-22, -4 - up); g.lineTo(-10, -8); g.lineTo(10, -8); g.lineTo(22, -4 - up); g.stroke();
  } else if (id === 'open') {
    const w = 18 + ph * 18;
    g.beginPath(); g.moveTo(-w, -8); g.lineTo(w, -8); g.stroke();
  } else if (id === 'right_up') {
    g.beginPath(); g.moveTo(-16, 10); g.lineTo(-8, -6); g.lineTo(10, -8); g.lineTo(22, -32); g.stroke();
  } else if (id === 'left_up') {
    g.beginPath(); g.moveTo(-22, -32); g.lineTo(-10, -8); g.lineTo(8, -6); g.lineTo(16, 10); g.stroke();
  } else if (id === 'clap') {
    const gap = 3 + (1 - ph) * 14;
    g.beginPath(); g.moveTo(-gap, 0); g.lineTo(-16, 4); g.lineTo(-8, -6); g.moveTo(gap, 0); g.lineTo(16, 4); g.lineTo(8, -6); g.stroke();
  } else {
    const tilt = Math.sin(t * 2) * 8;
    g.beginPath(); g.moveTo(-20, 4 + tilt); g.lineTo(-8, -6); g.lineTo(8, -6); g.lineTo(20, 4 - tilt); g.stroke();
  }
  g.restore();
}

function createStretch({ speed, mode, vision, who }) {
  const MOVES = [
    { id: 'both_up',  en: 'ARM RAISE STRETCH',  name: '양손 천천히 만세',   say: '숨을 들이마시며 두 손을 편한 높이까지 천천히 올려 보세요.' },
    { id: 'open',     en: 'CHEST OPENER',       name: '가슴 활짝 펴기',     say: '양팔을 옆으로 활짝 펴서 가슴을 시원하게 열어 주세요.' },
    { id: 'right_up', en: 'RIGHT ARM REACH',    name: '오른팔 하늘로 쭉',   say: '오른팔을 편안한 높이까지 천천히 올려 보세요.' },
    { id: 'left_up',  en: 'LEFT ARM REACH',     name: '왼팔 하늘로 쭉',     say: '이번엔 왼팔을 천천히 하늘로 올려 보세요.' },
    { id: 'clap',     en: 'RHYTHM CLAP',        name: '리듬 박수 치기',     say: '앞에서 두 손을 모아 경쾌하게 박수를 쳐 볼까요?' },
    { id: 'tilt',     en: 'SIDE BALANCE',       name: '어깨 좌우 기울기',   say: '어깨 힘을 빼고 상체를 좌우로 부드럽게 기울여 보세요.' }
  ];
  const HOLD = mode === 'group' ? (speed === 'slow' ? 5.0 : 3.8) : (speed === 'slow' ? 2.4 : 1.8);
  const rip = new MintRipples();
  let idx = 0, hold = 0, restT = 0, done = false;

  function announce() {
    if (idx >= MOVES.length) { done = true; sfx.clap(); return; }
    hold = 0; restT = 0;
    speak(`${idx + 1}번째 동작, ${MOVES[idx].name}. ${MOVES[idx].say}`, { priority: true });
  }
  announce();

  return {
    get done() { return done; },
    hint() { sfx.hint(); speak(MOVES[idx].say, { priority: true }); },
    skip() { idx++; announce(); },
    update(dt) {
      if (done) return;
      rip.update(dt);
      if (restT > 0) { restT -= dt; if (restT <= 0) { idx++; announce(); } return; }
      const ok = mode === 'group' ? true : vision.checkStretch(MOVES[idx].id);
      if (ok) hold += dt; else hold = Math.max(0, hold - dt * 0.4);
      if (hold >= HOLD) {
        restT = 1.6; sfx.ok(); rip.add(195, 290, '#2DD4BF', 150);
        speak('참 잘하셨습니다. 숨을 천천히 내쉬어 주세요.', { priority: true });
      }
    },
    draw(g, t) {
      vision.drawBackdrop(g);
      const m = MOVES[Math.min(idx, MOVES.length - 1)];
      drawGlassTopHud(g, {
        sub: 'UPPER BODY STRETCH & MOBILITY', title: m.name,
        rightLabel: 'REPS', rightVal: `${Math.min(idx + 1, MOVES.length)} / ${MOVES.length}`,
        progress: idx / MOVES.length, who
      });

      const x = 36, y = 148, w = 295, h = 420, cx = x + w / 2, cy = y + 148, R = 92;
      g.save();
      rr(g, x, y, w, h, 26);
      g.fillStyle = 'rgba(13,25,40,.84)'; g.fill();
      g.strokeStyle = restT > 0 ? '#2DD4BF' : 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.stroke();

      const p = restT > 0 ? 1 : Math.min(1, hold / HOLD);
      g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 14; g.stroke();
      if (p > 0.01) {
        const rg = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
        rg.addColorStop(0, '#2DD4BF'); rg.addColorStop(1, '#FBBF24');
        g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
        g.strokeStyle = rg; g.lineWidth = 14; g.lineCap = 'round'; g.stroke();
      }
      drawMiniPostureIcon(g, m.id, cx, cy - 16, t);
      g.fillStyle = '#FFFFFF'; g.font = '900 34px Archivo,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(`${Math.round(p * 100)}%`, cx, cy + 36);
      g.fillStyle = '#94A3B8'; g.font = '700 12px Archivo,sans-serif';
      g.fillText('COMPLETE', cx, cy + 59);

      g.fillStyle = '#5EEAD4'; g.font = '800 12px Archivo,sans-serif';
      g.fillText(m.en, cx, y + 292);
      g.fillStyle = '#FFFFFF'; g.font = '900 24px "Noto Sans KR",sans-serif';
      g.fillText(m.name, cx, y + 328);
      g.fillStyle = '#94A3B8'; g.font = '700 14px "Noto Sans KR",sans-serif';
      g.fillText(mode === 'group' ? '단체 체조 모드 진행 중' : '실시간 AI 자세 가이드 작동 중', cx, y + 372);
      g.restore();

      rip.draw(g);
      bottomCue(g, restT > 0 ? '참 잘하셨습니다 · 잠깐 숨을 고르세요' : (mode === 'group' ? '어르신 모두 함께 천천히 따라 해 보세요' : m.say), restT > 0 ? '#2DD4BF' : 'rgba(255,255,255,.25)');
    },
    result() {
      return {
        summary: `데일리 활력 체조 ${MOVES.length}동작 완주`,
        detail: `상체 스트레칭 · 모빌리티 ${MOVES.length}동작 완료`
      };
    }
  };
}

export function createSilverGame(id, ctx) {
  if (id === 'harvest') return createHarvest(ctx);
  if (id === 'market') return createMarket(ctx);
  if (id === 'lantern') return createLantern(ctx);
  return createStretch(ctx);
}
